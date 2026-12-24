import { createHash, createHmac, randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (typeof stored !== "string") return false;

  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const derived = scryptSync(password, parts[1], 64).toString("hex");
    const actual = Buffer.from(derived, "hex");
    const expected = Buffer.from(parts[2], "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = await derive(password, Buffer.from(salt, "hex"));
  const expected = Buffer.from(hash, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

export const newToken = () => randomBytes(32).toString("hex");
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
// 32 base32 characters = 160-bit secret
export const newTotpSecret = () => Array.from(randomBytes(32), (b) => ALPHABET[b % 32]).join("");

function base32Decode(text: string): Buffer {
  let bits = "";
  for (const char of text) bits += ALPHABET.indexOf(char).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
}

// RFC 6238 TOTP (works with Google / Microsoft Authenticator)
export function totp(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Returns the matching time step (allows 30s clock drift), or null. */
export function matchTotp(secret: string, code: string, now: number): number | null {
  const current = Math.floor(now / 30_000);
  for (const step of [current - 1, current, current + 1]) {
    const expected = totp(secret, step).toString().padStart(6, "0");
    if (expected.length === code.length && timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return step;
  }
  return null;
}
