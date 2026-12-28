import { prisma } from "../config/database.config";
import { gstFor, payoutPerMin, round2 } from "../lib/money";
import { callProvider } from "../providers";

export const endConsultation = async (consultationId: string) => {
  // Disconnect the external call before completing billing.
  const activeSessions = await prisma.callSession.findMany({
    where: {
      consultationId,
      endedAt: null,
    },
    select: {
      providerCallId: true,
    },
  });

  // Provider disconnect failure must not block billing cleanup.
  for (const session of activeSessions) {
    if (session.providerCallId) {
      try {
        await callProvider.endCall(session.providerCallId);
      } catch (error) {
        console.error("Call provider disconnect failed:", error);
      }
    }
  }

  return prisma.$transaction(async (tx) => {
    const consultation = await tx.consultation.findUnique({
      where: { id: consultationId },
      include: {
        user: true,
        astrologer: true,
      },
    });

    if (!consultation) {
      throw new Error("Consultation not found");
    }

    if (consultation.status !== "ACTIVE") {
      throw new Error("Consultation is already inactive");
    }

    if (!consultation.startedAt) {
      throw new Error("Consultation start time not found");
    }

    const endTime = new Date();

    const durationSeconds = Math.max(
      60,
      Math.floor(
        (endTime.getTime() - consultation.startedAt.getTime()) / 1000
      )
    );

    const minutes = Math.ceil(durationSeconds / 60);

    const ratePerMin =
      consultation.ratePerMin > 0
        ? consultation.ratePerMin
        : 10;

    const baseCharge = consultation.user.isNewUserOffer
      ? 5
      : round2(minutes * ratePerMin);

    const gstAmount = gstFor(baseCharge);
    const totalAmount = round2(baseCharge + gstAmount);

    if (consultation.user.walletBalance < totalAmount) {
      throw new Error("Insufficient wallet balance");
    }

    const perMinute = payoutPerMin(consultation.astrologer.level);

    let astrologerEarning = round2(minutes * perMinute);

    if (!consultation.astrologer.isFirstCallDone) {
      astrologerEarning = Math.max(astrologerEarning, 10);

      await tx.astrologer.update({
        where: { id: consultation.astrologerId },
        data: { isFirstCallDone: true },
      });
    }

    const newBalance = round2(
      consultation.user.walletBalance - totalAmount
    );

    await tx.user.update({
      where: { id: consultation.userId },
      data: {
        walletBalance: newBalance,
        ...(consultation.user.isNewUserOffer
          ? { isNewUserOffer: false }
          : {}),
      },
    });

    await tx.walletLedger.create({
      data: {
        userId: consultation.userId,
        type: "CONSULTATION_DEBIT",
        direction: "DEBIT",
        baseAmount: baseCharge,
        gstAmount,
        totalPaid: totalAmount,
        balanceAfter: newBalance,
        referenceId: consultation.id,
        description: `Consultation ${minutes} min`,
      },
    });

    const updatedConsultation = await tx.consultation.update({
      where: { id: consultation.id },
      data: {
        status: "COMPLETED",
        endedAt: endTime,
        durationSeconds,
        baseCharge,
        gstAmount,
        astrologerEarning,
      },
    });

    await tx.callSession.updateMany({
      where: {
        consultationId: consultation.id,
        endedAt: null,
      },
      data: {
        endedAt: endTime,
        endReason: "SYSTEM",
      },
    });

    await tx.astrologer.update({
      where: { id: consultation.astrologerId },
      data: {
        totalCalls: { increment: 1 },
      },
    });

    return {
      consultation: updatedConsultation,
      minutes,
      durationSeconds,
      baseCharge,
      gstAmount,
      totalAmount,
      astrologerEarning,
      remainingBalance: newBalance,
    };
  });
};