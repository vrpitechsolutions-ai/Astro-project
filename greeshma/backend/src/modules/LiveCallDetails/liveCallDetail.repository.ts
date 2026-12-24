import {
  Role,
  ConsultationMode,
  ConsultationStatus,
} from "@prisma/client";

import { prisma } from "../../config/database.config";

// Get live call details by consultation ID
export const getLiveCallDetailById = async (consultationId: string) => {
  return prisma.consultation.findUnique({
    where: { id: consultationId },
    select: {
      id: true,
      status: true,
      mode: true,
      startedAt: true,
      endedAt: true,
      durationSeconds: true,
      billingSeconds: true,
      ratePerMin: true,
      baseCharge: true,
      gstAmount: true,
      astrologerEarning: true,
      user: { select: { id: true, name: true, mobile: true } },
      astrologer: {
        select: {
          id: true,
          name: true,
          level: true,
          rating: true,
          avgCallMinutes: true,
        },
      },
      callSessions: {
        select: {
          id: true,
          provider: true,
          providerCallId: true,
          startedAt: true,
          endedAt: true,
          endReason: true,
          createdAt: true,
        },
        orderBy: { startedAt: "desc" },
      },
      quotations: {
        select: {
          id: true,
          quoteCode: true,
          poojaName: true,
          amount: true,
          status: true,
        },
      },
    },
  });
};

// Flag live call for admin review
export const flagLiveCallForReview = async (
  consultationId: string,
  adminId: string,
  adminRole: Role,
  reason?: string
) => {
  const consultation = await prisma.consultation.findUnique({
    where: { id: consultationId },
    select: { id: true },
  });

  if (!consultation) throw new Error("Consultation not found");

  return prisma.auditLog.create({
    data: {
      actorId: adminId,
      actorRole: adminRole,
      action: "LIVE_CALL_FLAGGED_FOR_REVIEW",
      targetType: "Consultation",
      targetId: consultationId,
      metadata: { reason: reason || "Flagged by admin" },
    },
  });
};

// Get call sessions
export const getCallSessionsByConsultationId = async (
  consultationId: string
) => {
  return prisma.callSession.findMany({
    where: { consultationId },
    orderBy: { startedAt: "desc" },
  });
};

// Get live calls with filters and pagination
export const getLiveCalls = async (
  status?: ConsultationStatus,
  mode?: ConsultationMode,
  page: number = 1,
  limit: number = 10
) => {
  const where = {
    ...(status ? { status } : {}),
    ...(mode ? { mode } : {}),
  };

  const [calls, total] = await Promise.all([
    prisma.consultation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        status: true,
        mode: true,
        startedAt: true,
        endedAt: true,
        durationSeconds: true,
        billingSeconds: true,
        ratePerMin: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
        astrologer: {
          select: { id: true, name: true, avgCallMinutes: true },
        },
      },
    }),
    prisma.consultation.count({ where }),
  ]);

  return {
    calls,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

// Average duration of completed calls
export const getAverageCallDurationFromDatabase = async (
  astrologerId: string
) => {
  const result = await prisma.consultation.aggregate({
    where: {
      astrologerId,
      status: ConsultationStatus.COMPLETED,
    },
    _avg: { durationSeconds: true },
    _count: { id: true },
  });

  return {
    averageDurationSeconds: Math.round(result._avg.durationSeconds || 0),
    completedCalls: result._count.id,
  };
};

// Get connection quality events recorded by the call provider
export const getConnectionQualityEvents = async (
  consultationId: string
) => {
  return prisma.consultationEvent.findMany({
    where: {
      consultationId,
      type: "CONNECTION_QUALITY",
    },
    orderBy: { createdAt: "desc" },
  });
};

// Get flagged keyword events
export const getFlaggedKeywordEvents = async (
  consultationId: string
) => {
  return prisma.consultationEvent.findMany({
    where: {
      consultationId,
      type: "FLAGGED_KEYWORD",
    },
    orderBy: { createdAt: "desc" },
  });
};

// Record an authorized Listen In request for audit purposes.
// This does not establish an audio stream.
export const createListenInAuditLog = async (
  consultationId: string,
  adminId: string,
  adminRole: Role
) => {
  const consultation = await prisma.consultation.findUnique({
    where: { id: consultationId },
    select: { id: true, status: true },
  });

  if (!consultation) throw new Error("Consultation not found");
  if (consultation.status !== ConsultationStatus.ACTIVE) {
    throw new Error("Only active calls can be monitored");
  }

  return prisma.auditLog.create({
    data: {
      actorId: adminId,
      actorRole: adminRole,
      action: "LIVE_CALL_LISTEN_IN_REQUESTED",
      targetType: "Consultation",
      targetId: consultationId,
      metadata: {
        note: "Admin monitoring requested; provider integration required",
      },
    },
  });
};