import crypto from 'crypto';
import { envConfig } from '../config/env.config';

export function sha256(input: string) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function hashOtp(code: string) {
  return crypto.createHmac('sha256', envConfig.jwtSecret).update(code).digest('hex');
}

export function constantTimeEqualHex(a: string, b: string) {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string) {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const derived = crypto.scryptSync(password, parts[1], 64).toString('hex');
  return constantTimeEqualHex(derived, parts[2]);
}

export function randomHex(bytes = 16) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function randomOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}
