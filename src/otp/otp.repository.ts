import { prisma } from "../config/prisma";

export class OtpRepository {
  async countRecentOtps(phone: string, since: Date) {
    return prisma.otp_challenges.count({
      where: {
        phone,
        created_at: {
          gte: since,
        },
      },
    });
  }

  async createOtp(
    phone: string,
    otpHash: string,
    expiresAt: Date
  ) {
    return prisma.otp_challenges.create({
      data: {
        phone,
        otp_hash: otpHash,
        purpose: "LOGIN",
        expires_at: expiresAt,
      },
    });
  }

  async findLatestOtp(phone: string) {
    return prisma.otp_challenges.findFirst({
      where: {
        phone,
        verified_at: null,
      },
      orderBy: {
        created_at: "desc",
      },
    });
  }

  async incrementAttempts(id: number) {
    return prisma.otp_challenges.update({
      where: { id },
      data: {
        attempts: {
          increment: 1,
        },
      },
    });
  }

  async markVerified(id: number) {
    return prisma.otp_challenges.update({
      where: { id },
      data: {
        verified_at: new Date(),
      },
    });
  }
}