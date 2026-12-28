import jwt, { JwtPayload } from 'jsonwebtoken';
import { OtpPurpose, Role } from '@prisma/client';
import { z } from 'zod';
import { envConfig } from '../config/env.config';
import { prisma } from '../config/database.config';
import { HttpError, parseBody } from '../lib/http';
import { isValidMobile, normalizeMobile } from '../lib/money';
import { constantTimeEqualHex, hashOtp, randomHex, randomOtp, sha256, verifyPassword } from '../lib/security';
import { otpProvider } from '../providers';
import { Principal, loadPrincipal, requirePrincipal } from './principal.service';

const roleSchema = z.enum(['USER', 'ASTROLOGER']);
const purposeSchema = z.enum(['LOGIN', 'SIGNUP']);

export const sendOtpSchema = z.object({
  mobile: z.string().min(6),
  role: roleSchema,
  purpose: purposeSchema.default('LOGIN'),
});

export const verifyOtpSchema = z.object({
  mobile: z.string().min(6),
  otp: z.string().min(4).max(8),
  role: roleSchema,
  purpose: purposeSchema.default('LOGIN'),
});

export const signupSchema = z.object({
  verificationToken: z.string().optional(),
  mobile: z.string().optional(),
  otp: z.string().optional(),
  role: roleSchema,
  purpose: purposeSchema.optional(),
  name: z.string().min(1).optional(),
  dob: z.string().optional(),
  birthTime: z.string().optional(),
  birthPlace: z.string().optional(),
  gender: z.string().optional(),
  email: z.string().email().optional(),
  experienceYears: z.coerce.number().min(0).optional(),
  languages: z.array(z.string()).optional(),
  specialities: z.array(z.string()).optional(),
  certificates: z.array(z.string()).optional(),
  termsAccepted: z.boolean().optional(),
});

export const loginSchema = z.object({
  verificationToken: z.string().optional(),
  mobile: z.string().optional(),
  otp: z.string().optional(),
  role: roleSchema,
  purpose: purposeSchema.optional(),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export const logoutSchema = z.object({ refreshToken: z.string().optional() });
export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  twoFactorCode: z.string().optional(),
});

interface AccessClaims extends JwtPayload {
  id: string;
  role: Role;
  type: 'access';
}

interface VerifyClaims extends JwtPayload {
  mobile: string;
  role: Role;
  purpose: OtpPurpose;
  requestId: string;
  type: 'verify';
}

interface RefreshClaims extends JwtPayload {
  id: string;
  role: Role;
  type: 'refresh';
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  principal: Principal;
  token: string;
  role: Role;
  profile: unknown;
}

function durationSeconds(value: string) {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return 3600;
  const multiplier: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return Number(match[1]) * (multiplier[match[2]] || 1);
}

function signAccess(id: string, role: Role) {
  return jwt.sign({ id, role, type: 'access' }, envConfig.jwtSecret, { expiresIn: envConfig.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

function signRefresh(id: string, role: Role) {
  return jwt.sign({ id, role, type: 'refresh', jti: randomHex(8) }, envConfig.jwtRefreshSecret, { expiresIn: envConfig.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'] });
}

function signVerification(mobile: string, role: Role, purpose: OtpPurpose, requestId: string) {
  return jwt.sign({ mobile, role, purpose, requestId, type: 'verify' }, envConfig.jwtSecret, { expiresIn: '10m' });
}

export function createRealtimeTicket(id: string, role: Role) {
  return jwt.sign({ id, role, type: 'realtime' }, envConfig.realtimeTicketSecret, { expiresIn: `${envConfig.realtimeTicketTtlSeconds}s` });
}

export function verifyRealtimeTicket(ticket: string): AccessClaims {
  const claims = jwt.verify(ticket, envConfig.realtimeTicketSecret) as Omit<AccessClaims, 'type'> & { type: string };
  if (claims.type !== 'realtime' || !claims.id || !claims.role) throw new Error('Invalid realtime ticket');
  return claims as AccessClaims;
}

export function verifyAccessToken(token: string): AccessClaims {
  const claims = jwt.verify(token, envConfig.jwtSecret) as AccessClaims;
  if (claims.type !== 'access' || !claims.id || !claims.role) throw new Error('Invalid access token');
  return claims;
}

function principalFromRaw(raw: any, role: Role): Principal {
  if (role === 'ADMIN') return { id: raw.id, role: 'ADMIN', status: 'ACTIVE', name: raw.name, mobile: '' };
  if (role === 'ASTROLOGER') return { id: raw.id, role: 'ASTROLOGER', status: raw.status, name: raw.name, mobile: raw.mobile };
  return { id: raw.id, role: 'USER', status: raw.status, name: raw.name || raw.mobile, mobile: raw.mobile };
}

async function createSession(raw: any, role: Role): Promise<Session> {
  const principal = principalFromRaw(raw, role);
  const accessToken = signAccess(principal.id, role);
  const refreshToken = signRefresh(principal.id, role);
  const ttl = durationSeconds(envConfig.jwtRefreshExpiresIn);
  await prisma.refreshSession.create({
    data: {
      tokenHash: sha256(refreshToken),
      principalId: principal.id,
      role,
      userId: role === 'USER' ? principal.id : null,
      astrologerId: role === 'ASTROLOGER' ? principal.id : null,
      expiresAt: new Date(Date.now() + ttl * 1000),
    },
  });
  if (role === 'USER') await prisma.user.update({ where: { id: principal.id }, data: { lastLoginAt: new Date() } }).catch(() => undefined);
  if (role === 'ASTROLOGER') await prisma.astrologer.update({ where: { id: principal.id }, data: { lastOnlineAt: new Date() } }).catch(() => undefined);
  return {
    accessToken,
    refreshToken,
    expiresIn: durationSeconds(envConfig.jwtExpiresIn),
    principal,
    token: accessToken,
    role,
    profile: raw,
  };
}

function validateMobileInput(value?: string) {
  const mobile = normalizeMobile(value || '');
  if (!isValidMobile(mobile)) throw new HttpError(400, 'Enter a valid 10-digit mobile number');
  return mobile;
}

async function issueVerification(input: { mobile?: string; otp?: string; role: Role; purpose?: OtpPurpose }) {
  if (input.otp) {
    const result = await authService.verifyOtp({
      mobile: input.mobile || '',
      otp: input.otp,
      role: input.role,
      purpose: input.purpose || 'LOGIN',
    });
    const claims = jwt.verify(result.verificationToken, envConfig.jwtSecret) as VerifyClaims;
    return claims;
  }
  if (!input.mobile && !input.otp) throw new HttpError(400, 'verificationToken or mobile+otp is required');
  return undefined;
}

async function claimsFromToken(token: string | undefined, role: Role, purpose: OtpPurpose): Promise<VerifyClaims> {
  if (!token) throw new HttpError(400, 'verificationToken is required');
  try {
    const claims = jwt.verify(token, envConfig.jwtSecret) as VerifyClaims;
    if (claims.type !== 'verify') throw new Error('Wrong token type');
    if (claims.role !== role) throw new HttpError(400, 'Token role does not match request');
    if (claims.purpose !== purpose && claims.purpose !== 'SIGNUP') throw new HttpError(400, 'Token purpose is not valid for this operation');
    return claims;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Invalid or expired verification token');
  }
}

export const authService = {
  async sendOtp(raw: unknown) {
    const input = parseBody(sendOtpSchema, raw);
    const mobile = validateMobileInput(input.mobile);
    if (!envConfig.isDev) {
      const recent = await prisma.otpVerification.findFirst({
        where: { mobile, role: input.role, purpose: input.purpose, consumedAt: null, createdAt: { gte: new Date(Date.now() - envConfig.otpResendAfterSeconds * 1000) } },
        orderBy: { createdAt: 'desc' },
      });
      if (recent) throw new HttpError(429, 'OTP requested too recently. Please wait before resending.');
    }
    const code = envConfig.isDev ? envConfig.otpDevCode : randomOtp();
    const requestId = randomHex(12);
    await otpProvider.send({ mobile, code, purpose: input.purpose, requestId });
    await prisma.otpVerification.create({
      data: {
        requestId,
        mobile,
        role: input.role,
        purpose: input.purpose,
        codeHash: hashOtp(code),
        expiresAt: new Date(Date.now() + envConfig.otpExpiresInSeconds * 1000),
      },
    });
    return {
      requestId,
      expiresInSeconds: envConfig.otpExpiresInSeconds,
      resendAfterSeconds: envConfig.otpResendAfterSeconds,
      ...(envConfig.isDev ? { devOtp: code } : {}),
    };
  },

  async verifyOtp(raw: unknown) {
    const input = parseBody(verifyOtpSchema, raw);
    const mobile = validateMobileInput(input.mobile);
    const record = await prisma.otpVerification.findFirst({
      where: { mobile, role: input.role, purpose: input.purpose, consumedAt: null, expiresAt: { gte: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) {
      if (!envConfig.isDev) throw new HttpError(400, 'OTP request not found or expired');
      if (input.otp !== envConfig.otpDevCode) throw new HttpError(400, 'Invalid OTP');
      return { verificationToken: signVerification(mobile, input.role, input.purpose, 'dev-fallback'), expiresInSeconds: 600 };
    }
    if (record.attempts >= envConfig.otpMaxAttempts) throw new HttpError(429, 'Too many OTP attempts. Request a new OTP.');
    const matched = constantTimeEqualHex(hashOtp(input.otp), record.codeHash);
    await prisma.otpVerification.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
    if (!matched) throw new HttpError(400, 'Invalid OTP');
    await prisma.otpVerification.update({ where: { id: record.id }, data: { consumedAt: new Date(), verifiedAt: new Date() } });
    return { verificationToken: signVerification(mobile, input.role, input.purpose, record.requestId), expiresInSeconds: 600 };
  },

  async signup(raw: unknown) {
    const input = parseBody(signupSchema, raw);
    const purpose: OtpPurpose = input.purpose || 'SIGNUP';
    const fallbackClaims = input.verificationToken ? undefined : await issueVerification({ mobile: input.mobile, otp: input.otp, role: input.role, purpose });
    const claims = fallbackClaims || await claimsFromToken(input.verificationToken, input.role, purpose);
    const mobile = claims ? claims.mobile : validateMobileInput(input.mobile);

    if (input.role === 'ASTROLOGER') {
      const existing = await prisma.astrologer.findUnique({ where: { mobile } });
      if (existing) throw new HttpError(409, `Astrologer application already submitted. Status: ${existing.status}`);
      const existingUser = await prisma.user.findUnique({ where: { mobile } });
      if (existingUser) throw new HttpError(409, 'Mobile registered as USER. Login as USER or use another number.');
      if (!input.name) throw new HttpError(400, 'Full name is required for astrologer application');
      const astrologer = await prisma.astrologer.create({
        data: {
          expertId: `AST-${Date.now().toString(36).toUpperCase()}`,
          mobile,
          name: input.name,
          email: input.email,
          experienceYears: input.experienceYears ?? 1,
          languages: input.languages?.length ? input.languages : ['English', 'Hindi'],
          specialities: input.specialities?.length ? input.specialities : ['Vedic', 'Kundali'],
          certificates: input.certificates || [],
          termsAccepted: input.termsAccepted === true,
          status: 'PENDING',
        },
      });
      return createSession(astrologer, 'ASTROLOGER');
    }

    const existing = await prisma.user.findUnique({ where: { mobile } });
    if (existing) throw new HttpError(409, 'Mobile already registered. Please login.');
    const existingAstrologer = await prisma.astrologer.findUnique({ where: { mobile } });
    if (existingAstrologer) throw new HttpError(409, 'Mobile registered as ASTROLOGER. Login as ASTROLOGER or use another number.');
    const user = await prisma.user.create({
      data: {
        mobile,
        name: input.name || mobile,
        email: input.email,
        dob: input.dob,
        birthTime: input.birthTime,
        birthPlace: input.birthPlace,
        gender: input.gender,
        profileCompleted: Boolean(input.dob && input.birthTime && input.birthPlace),
      },
    });
    return createSession(user, 'USER');
  },

  async login(raw: unknown) {
    const input = parseBody(loginSchema, raw);
    const purpose: OtpPurpose = input.purpose || 'LOGIN';
    const fallbackClaims = input.verificationToken ? undefined : await issueVerification({ mobile: input.mobile, otp: input.otp, role: input.role, purpose });
    const claims = fallbackClaims || await claimsFromToken(input.verificationToken, input.role, purpose);
    const mobile = claims ? claims.mobile : validateMobileInput(input.mobile);

    if (input.role === 'ASTROLOGER') {
      const astrologer = await prisma.astrologer.findUnique({ where: { mobile } });
      if (!astrologer) throw new HttpError(404, 'Astrologer application not found. Apply as astrologer first.');
      if (astrologer.status === 'REJECTED') throw new HttpError(403, 'Application rejected. Contact support.');
      return createSession(astrologer, 'ASTROLOGER');
    }
    const user = await prisma.user.findUnique({ where: { mobile } });
    if (!user || user.deletedAt) throw new HttpError(404, 'User not registered. Signup first.');
    if (user.status === 'BLOCKED') throw new HttpError(403, 'User account is blocked');
    return createSession(user, 'USER');
  },

  async refresh(raw: unknown) {
    const input = parseBody(refreshSchema, raw);
    let claims: RefreshClaims;
    try {
      claims = jwt.verify(input.refreshToken, envConfig.jwtRefreshSecret) as RefreshClaims;
      if (claims.type !== 'refresh') throw new Error('Wrong token type');
    } catch {
      throw new HttpError(401, 'Invalid or expired refresh token');
    }
    const tokenHash = sha256(input.refreshToken);
    const session = await prisma.refreshSession.findUnique({ where: { tokenHash } });
    if (!session || session.revokedAt || session.expiresAt < new Date() || session.principalId !== claims.id) {
      throw new HttpError(401, 'Refresh session is revoked or expired');
    }
    await prisma.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    const context = await requirePrincipal(claims.id, claims.role);
    return createSession(context.raw, claims.role);
  },

  async logout(raw: unknown, principal?: Principal) {
    const input = parseBody(logoutSchema, raw || {});
    if (input.refreshToken) {
      await prisma.refreshSession.updateMany({ where: { tokenHash: sha256(input.refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
    } else if (principal) {
      await prisma.refreshSession.updateMany({ where: { principalId: principal.id, role: principal.role, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    return { loggedOut: true };
  },

  async me(principal: Principal) {
    const context = await requirePrincipal(principal.id, principal.role);
    return { principal: context.principal, profile: context.raw };
  },

  async adminLogin(raw: unknown) {
    const input = parseBody(adminLoginSchema, raw);
    const admin = await prisma.admin.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!admin) throw new HttpError(401, 'Invalid credentials');
    if (!verifyPassword(input.password, admin.passwordHash)) throw new HttpError(401, 'Invalid credentials');
    if (admin.twoFactorEnabled && input.twoFactorCode !== envConfig.admin2faCode) throw new HttpError(401, 'Invalid two-factor code');
    return createSession(admin, 'ADMIN');
  },
};
