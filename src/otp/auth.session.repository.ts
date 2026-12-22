import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export async function saveRefreshToken(
  userId: number,
  deviceId: number,
  deviceName: string,
  tokenHash: string,
  expiresAt: Date
) {
  return prisma.session.create({
    data: {
      userId,
      deviceId,
      deviceName,
      refreshTokenHash: tokenHash,
      expiresAt,
    },
  });
}