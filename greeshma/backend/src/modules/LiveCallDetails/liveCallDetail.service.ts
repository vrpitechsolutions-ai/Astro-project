import {
  Role,
  ConsultationMode,
  ConsultationStatus,
} from "@prisma/client";

import {
  getLiveCallDetailById,
  flagLiveCallForReview,
  getCallSessionsByConsultationId,
  getLiveCalls,
  getAverageCallDurationFromDatabase,
  getConnectionQualityEvents,
  getFlaggedKeywordEvents,
  createListenInAuditLog,
} from "./liveCallDetail.repository";

export const getLiveCallDetail = async (consultationId: string) => {
  const consultation = await getLiveCallDetailById(consultationId);
  if (!consultation) throw new Error("Live call detail not found");
  return consultation;
};

export const flagLiveCall = async (
  consultationId: string,
  adminId: string,
  adminRole: Role,
  reason?: string
) => {
  const result = await flagLiveCallForReview(
    consultationId,
    adminId,
    adminRole,
    reason
  );

  return {
    message: "Live call flagged for review successfully",
    data: result,
  };
};

export const getCallSessions = async (consultationId: string) => {
  const consultation = await getLiveCallDetailById(consultationId);
  if (!consultation) throw new Error("Consultation not found");

  return getCallSessionsByConsultationId(consultationId);
};

export const getLiveCallsList = async (
  status?: ConsultationStatus,
  mode?: ConsultationMode,
  page: number = 1,
  limit: number = 10
) => {
  if (page < 1 || limit < 1 || limit > 100) {
    throw new Error("Invalid page or limit");
  }

  return getLiveCalls(status, mode, page, limit);
};

export const getAverageCallDuration = async (astrologerId: string) => {
  if (!astrologerId) throw new Error("Astrologer ID is required");

  return getAverageCallDurationFromDatabase(astrologerId);
};

export const getConnectionQuality = async (consultationId: string) => {
  const consultation = await getLiveCallDetailById(consultationId);
  if (!consultation) throw new Error("Consultation not found");

  return getConnectionQualityEvents(consultationId);
};

export const getFlaggedKeywords = async (consultationId: string) => {
  const consultation = await getLiveCallDetailById(consultationId);
  if (!consultation) throw new Error("Consultation not found");

  return getFlaggedKeywordEvents(consultationId);
};

export const requestListenIn = async (
  consultationId: string,
  adminId: string,
  adminRole: Role
) => {
  return createListenInAuditLog(consultationId, adminId, adminRole);
};