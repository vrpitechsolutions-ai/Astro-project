import { hashPassword, matchTotp, newToken, sha256, verifyPassword } from "./security";
import type { Admin, PrismaClient } from "@prisma/client";

export class AuthError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;
const CHALLENGE_MS = 5 * 60_000;
export const SESSION_MS = 30 * 60_000;

const badCredentials = () => new AuthError(401, "INVALID_CREDENTIALS", "Invalid email or password");
const badChallenge = () => new AuthError(401, "CHALLENGE_EXPIRED", "Please log in again");

export function createAuthService(db: PrismaClient, now: () => number = Date.now) {
  // used for unknown emails so response time does not reveal which emails exist
  const dummyHash = hashPassword(newToken());

  /** Atomically counts the attempt BEFORE checking it. */
  async function reserveAttempt(email: string) {
    await db.adminLoginAttempt.createMany({ data: [{ email }], skipDuplicates: true });
    await db.adminLoginAttempt.updateMany({
      where: { email, lockedUntil: { lte: new Date(now()) } },
      data: { count: 0, lockedUntil: null },
    });
    const reserved = await db.adminLoginAttempt.updateMany({
      where: { email, count: { lt: MAX_FAILURES } },
      data: { count: { increment: 1 } },
    });
    if (!reserved.count) {
      throw new AuthError(429, "ACCOUNT_LOCKED", "Too many attempts. Try again in 15 minutes");
    }
    await db.adminLoginAttempt.updateMany({
      where: { email, count: { gte: MAX_FAILURES }, lockedUntil: null },
      data: { lockedUntil: new Date(now() + LOCK_MS) },
    });
  }

  async function issueToken(kind: "MFA" | "SESSION", adminId: string, ttl: number) {
    const token = newToken();
    await db.adminToken.create({
      data: { tokenHash: sha256(token), kind, adminId, expiresAt: new Date(now() + ttl) },
    });
    return token;
  }

  async function findToken(kind: "MFA" | "SESSION", token: string) {
    const row = await db.adminToken.findUnique({
      where: { tokenHash: sha256(token) },
      include: { admin: true },
    });
    return row && row.kind === kind && row.expiresAt.getTime() > now() ? row : null;
  }

  const publicAdmin = (a: Admin) => ({ id: a.id, email: a.email, name: a.name, role: "ADMIN" });

  function assertAllowed(admin: Admin) {
    if (!admin.isActive) throw new AuthError(403, "ACCOUNT_DISABLED", "Account is disabled");
  }

  return {
    async login(email: unknown, password: unknown) {
      if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
        throw new AuthError(400, "MISSING_FIELDS", "Email and password are required");
      }
      const key = email.trim().toLowerCase();
      if (key.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) {
        throw new AuthError(400, "INVALID_EMAIL", "Enter a valid email");
      }
      if (password.length > 128) throw new AuthError(400, "INVALID_PASSWORD", "Password is too long");

      await reserveAttempt(key);
      const admin = await db.admin.findUnique({ where: { email: key } });
      const ok = await verifyPassword(password, admin?.passwordHash ?? (await dummyHash));
      if (!admin || !ok) throw badCredentials();
      assertAllowed(admin);

      // give back this attempt; earlier failures stay until the OTP succeeds
      await db.adminLoginAttempt.updateMany({
        where: { email: key, count: { gt: 0 } },
        data: { count: { decrement: 1 }, lockedUntil: null },
      });
      return { mfaRequired: true, mfaToken: await issueToken("MFA", admin.id, CHALLENGE_MS) };
    },

    async verifyOtp(mfaToken: unknown, code: unknown) {
      if (typeof mfaToken !== "string" || !mfaToken) throw badChallenge();
      if (typeof code !== "string" || !/^[0-9]{6}$/.test(code)) {
        throw new AuthError(400, "INVALID_OTP_FORMAT", "Code must be 6 digits");
      }
      const challenge = await findToken("MFA", mfaToken);
      if (!challenge) throw badChallenge();
      const admin = challenge.admin;
      assertAllowed(admin);
      if (!admin.totpSecret) throw new AuthError(403, "OTP_NOT_SET_UP", "Authenticator is not set up");

      await reserveAttempt(admin.email);
      const step = matchTotp(admin.totpSecret, code, now());
      // the conditional update succeeds only once per code
      const used = step === null ? null : await db.admin.updateMany({
        where: { id: admin.id, lastTotpStep: { lt: step } },
        data: { lastTotpStep: step },
      });
      if (!used?.count) throw new AuthError(401, "INVALID_OTP", "Invalid or already used code");

      const consumed = await db.adminToken.deleteMany({ where: { tokenHash: challenge.tokenHash } });
      if (!consumed.count) throw badChallenge();
      await db.adminLoginAttempt.deleteMany({ where: { email: admin.email } });
      const sessionToken = await issueToken("SESSION", admin.id, SESSION_MS);
      return { sessionToken, admin: publicAdmin(admin) };
    },

    async authenticate(token: string | undefined) {
      const session = token ? await findToken("SESSION", token) : null;
      if (!session) throw new AuthError(401, "UNAUTHENTICATED", "Please log in");
      assertAllowed(session.admin);
      return publicAdmin(session.admin);
    },

    async logout(token: string | undefined) {
      if (token) await db.adminToken.deleteMany({ where: { tokenHash: sha256(token), kind: "SESSION" } });
    },
  };
}
