import { randomInt } from "node:crypto";

export const OTP_EXPIRY_MINUTES = 5;
export const OTP_MAX_REQUESTS = 3;
export const OTP_REQUEST_WINDOW_MINUTES = 10;
export const OTP_MAX_VERIFY_ATTEMPTS = 3;

export function generateOtp(): string {
  return randomInt(100000, 1000000).toString();
}

export function getOtpExpiry(): Date {
  return new Date(
    Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
  );
}

export function isOtpExpired(expiresAt: Date): boolean {
  return Date.now() >= expiresAt.getTime();
}