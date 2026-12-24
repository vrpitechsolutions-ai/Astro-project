import { Router } from "express";

import {
  getLiveCallsController,
  getLiveCallDetailController,
  getCallSessionsController,
  flagLiveCallController,
  getAverageCallDurationController,
  getConnectionQualityController,
  getFlaggedKeywordsController,
  requestListenInController,
} from "./liveCallDetail.controller";

import { authenticate, requireRole } from "../../middlewares/auth.middleware";

const router = Router();

// Get all live calls
router.get(
  "/",
  authenticate,
  requireRole("ADMIN"),
  getLiveCallsController
);

// Get average call duration
router.get(
  "/average-duration/:astrologerId",
  authenticate,
  requireRole("ADMIN"),
  getAverageCallDurationController
);

// Get call sessions
router.get(
  "/:id/call-sessions",
  authenticate,
  requireRole("ADMIN"),
  getCallSessionsController
);

// Get connection quality
router.get(
  "/:id/connection-quality",
  authenticate,
  requireRole("ADMIN"),
  getConnectionQualityController
);

// Get flagged keywords
router.get(
  "/:id/flagged-keywords",
  authenticate,
  requireRole("ADMIN"),
  getFlaggedKeywordsController
);

// Flag call for review
router.post(
  "/:id/flag",
  authenticate,
  requireRole("ADMIN"),
  flagLiveCallController
);

// Request listen-in audit
router.post(
  "/:id/listen-in",
  authenticate,
  requireRole("ADMIN"),
  requestListenInController
);

// Get individual live call details
router.get(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  getLiveCallDetailController
);

export default router;