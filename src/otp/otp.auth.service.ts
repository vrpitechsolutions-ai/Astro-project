import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "../config/prisma";
import {
  generateOtp,
  getOtpExpiry,
  OTP_MAX_REQUESTS,
  OTP_REQUEST_WINDOW_MINUTES,
  OTP_MAX_VERIFY_ATTEMPTS,
} from "./otp.service";
import {
  generateAccessToken,
  generateRefreshToken,
} from "./auth.tokens";

function hashOtp(phone: string, otp: string): string {
  const secret = process.env.OTP_HASH_SECRET;
  if (!secret) throw new Error("OTP_HASH_SECRET is missing");

  return createHmac("sha256", secret)
    .update(`${phone}:${otp}`)
    .digest("hex");
}

function matchesOtp(
  phone: string,
  otp: string,
  storedHash: string
): boolean {
  const actual = Buffer.from(hashOtp(phone, otp), "hex");
  const expected = Buffer.from(storedHash, "hex");

  return actual.length === expected.length &&
    timingSafeEqual(actual, expected);
}

export async function sendOtp(phone: string) {
  const since = new Date(
    Date.now() - OTP_REQUEST_WINDOW_MINUTES * 60_000
  );

  const count = await prisma.otp_challenges.count({
    where: {
      phone,
      created_at: { gte: since },
    },
  });

  if (count >= OTP_MAX_REQUESTS) {
    throw new Error("OTP request limit exceeded");
  }

  const otp = generateOtp();

  await prisma.otp_challenges.create({
    data: {
      phone,
      otp_hash: hashOtp(phone, otp),
      purpose: "LOGIN",
      expires_at: getOtpExpiry(),
    },
  });

  // SMS gateway integration must send `otp` here.
  // Never return OTP in production API responses.
  return { message: "OTP stored; SMS delivery pending" };
}

export async function verifyOtp(
  phone: string,
  otp: string,
  deviceId: number,
  deviceName: string
) {
  const challenge = await prisma.otp_challenges.findFirst({
    where: {
      phone,
      verified_at: null,
    },
    orderBy: { created_at: "desc" },
  });

  if (!challenge) {
    throw new Error("OTP not found");
  }

  if (challenge.expires_at.getTime() <= Date.now()) {
    throw new Error("OTP expired");
  }

  if (challenge.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    throw new Error("OTP blocked after 3 wrong attempts");
  }

  if (!matchesOtp(phone, otp, challenge.otp_hash)) {
    await prisma.otp_challenges.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });

    throw new Error("Invalid OTP");
  }

  const { token, tokenHash, expiresAt } =
    generateRefreshToken();

  const result = await prisma.$transaction(async (tx) => {
    const consumed = await tx.otp_challenges.updateMany({
      where: {
        id: challenge.id,
        verified_at: null,
        expires_at: { gt: new Date() },
        attempts: { lt: OTP_MAX_VERIFY_ATTEMPTS },
      },
      data: { verified_at: new Date() },
    });

    if (consumed.count !== 1) {
      throw new Error("OTP already used or expired");
    }

    const user = await tx.user.upsert({
      where: { phoneNumber: phone },
      update: {},
      create: { phoneNumber: phone },
    });

    const device = await tx.device.findFirst({
      where: { id: deviceId },
    });

    if (!device) {
      throw new Error("Device not found");
    }

    await tx.session.create({
      data: {
        userId: user.id,
        deviceId,
        deviceName,
        refreshTokenHash: tokenHash,
        expiresAt,
      },
    });

    return user;
  });

  return {
    accessToken: generateAccessToken(result.userId),
    refreshToken: token,
    userId: result.userId,
  };
}