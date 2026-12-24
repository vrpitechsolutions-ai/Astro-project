import { Request, Response } from "express";
import {
  Role,
  ConsultationMode,
  ConsultationStatus,
} from "@prisma/client";

import {
  getLiveCallDetail,
  flagLiveCall,
  getCallSessions,
  getLiveCallsList,
  getAverageCallDuration,
  getConnectionQuality,
  getFlaggedKeywords,
  requestListenIn,
} from "./liveCallDetail.service";

// Get all live calls
export const getLiveCallsController = async (req: Request, res: Response) => {
  try {
    const status = req.query.status as ConsultationStatus | undefined;
    const mode = req.query.mode as ConsultationMode | undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getLiveCallsList(status, mode, page, limit);

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get live calls",
    });
  }
};

// Get individual live call details
export const getLiveCallDetailController = async (req: Request, res: Response) => {
  try {
    const result = await getLiveCallDetail(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get call details",
    });
  }
};

// Get call sessions
export const getCallSessionsController = async (req: Request, res: Response) => {
  try {
    const result = await getCallSessions(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get call sessions",
    });
  }
};

// Flag a call for admin review
export const flagLiveCallController = async (req: Request, res: Response) => {
  try {
    const adminId = req.user?.id;
    const adminRole = req.user?.role as Role;

    if (!adminId || adminRole !== Role.ADMIN) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required",
      });
    }

    const result = await flagLiveCall(
      req.params.id,
      adminId,
      adminRole,
      req.body?.reason
    );

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to flag call",
    });
  }
};

// Get average call duration
export const getAverageCallDurationController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await getAverageCallDuration(req.params.astrologerId);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get average call duration",
    });
  }
};

// Get connection quality events
export const getConnectionQualityController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await getConnectionQuality(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get connection quality",
    });
  }
};

// Get flagged keyword events
export const getFlaggedKeywordsController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await getFlaggedKeywords(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to get flagged keywords",
    });
  }
};

// Record admin listen-in request for audit
export const requestListenInController = async (
  req: Request,
  res: Response
) => {
  try {
    const adminId = req.user?.id;
    const adminRole = req.user?.role as Role;

    if (!adminId || adminRole !== Role.ADMIN) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required",
      });
    }

    const result = await requestListenIn(
      req.params.id,
      adminId,
      adminRole
    );

    return res.status(200).json({
      success: true,
      message: "Listen-in request recorded",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Unable to record listen-in request",
    });
  }
};