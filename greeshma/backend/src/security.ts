import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(hash, "hex"));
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
    if (timingSafeEqual(Buffer.from(totp(secret, step)), Buffer.from(code))) return step;
  }
  return null;
}
