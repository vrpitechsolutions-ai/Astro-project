CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'SIGNUP');
CREATE TYPE "DevicePlatform" AS ENUM ('IOS', 'ANDROID', 'WEB');
CREATE TYPE "DocumentType" AS ENUM ('ID_PROOF', 'CERTIFICATE', 'DEGREE', 'PHOTO', 'OTHER');
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "PaymentProvider" AS ENUM ('MOCK', 'RAZORPAY', 'CASHFREE');
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED');
CREATE TYPE "PaymentPurpose" AS ENUM ('WALLET_RECHARGE', 'REMEDY_PAYMENT');
CREATE TYPE "NotificationType" AS ENUM ('CONSULTATION_INCOMING', 'CONSULTATION_ACCEPTED', 'CONSULTATION_REJECTED', 'CONSULTATION_ENDED', 'MESSAGE', 'WALLET_UPDATED', 'QUOTATION', 'PAYOUT', 'SYSTEM');
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED');
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'IMAGE', 'SYSTEM');
CREATE TYPE "RemedyType" AS ENUM ('FREE', 'PAID_POOJA', 'GEMSTONE', 'YANTRA', 'RITUAL', 'OTHER');
CREATE TYPE "CallEndReason" AS ENUM ('USER_ENDED', 'ASTROLOGER_ENDED', 'TIMEOUT', 'SYSTEM');
CREATE TYPE "LedgerDirection" AS ENUM ('CREDIT', 'DEBIT');
CREATE TYPE "LedgerStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REVERSED');

ALTER TYPE "ConsultationStatus" ADD VALUE 'REJECTED';

ALTER TABLE "User"
  ADD COLUMN "email" TEXT,
  ADD COLUMN "avatarUrl" TEXT,
  ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN "birthLat" DOUBLE PRECISION,
  ADD COLUMN "birthLng" DOUBLE PRECISION,
  ADD COLUMN "placeId" TEXT,
  ADD COLUMN "profileCompleted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "language" TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN "notificationTime" TEXT NOT NULL DEFAULT '09:00',
  ADD COLUMN "dailyHoroscope" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "lastLoginAt" TIMESTAMP(3),
  ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "Astrologer"
  ADD COLUMN "expertId" TEXT,
  ADD COLUMN "avatarUrl" TEXT,
  ADD COLUMN "bio" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "state" TEXT,
  ADD COLUMN "country" TEXT DEFAULT 'India',
  ADD COLUMN "isBusy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "breakUntil" TIMESTAMP(3),
  ADD COLUMN "lastOnlineAt" TIMESTAMP(3),
  ADD COLUMN "verificationNote" TEXT,
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "rejectedReason" TEXT,
  ADD COLUMN "consultationRatePerMin" DOUBLE PRECISION NOT NULL DEFAULT 10,
  ADD COLUMN "chatRatePerMin" DOUBLE PRECISION NOT NULL DEFAULT 6,
  ADD COLUMN "videoRatePerMin" DOUBLE PRECISION NOT NULL DEFAULT 12;

ALTER TABLE "Consultation"
  ADD COLUMN "topic" TEXT,
  ADD COLUMN "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "acceptedAt" TIMESTAMP(3),
  ADD COLUMN "rejectedAt" TIMESTAMP(3),
  ADD COLUMN "cancelReason" TEXT,
  ADD COLUMN "endReason" TEXT,
  ADD COLUMN "ratePerMin" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "offerApplied" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "holdAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "billingSeconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastBilledAt" TIMESTAMP(3),
  ADD COLUMN "chatRoomId" TEXT;

ALTER TABLE "WalletLedger"
  ADD COLUMN "direction" "LedgerDirection" NOT NULL DEFAULT 'CREDIT',
  ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'INR',
  ADD COLUMN "status" "LedgerStatus" NOT NULL DEFAULT 'COMPLETED',
  ADD COLUMN "sourceType" TEXT,
  ADD COLUMN "sourceId" TEXT,
  ADD COLUMN "idempotencyKey" TEXT,
  ADD COLUMN "metadata" JSONB;

ALTER TABLE "RemedyQuotation"
  ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'INR',
  ADD COLUMN "expiresAt" TIMESTAMP(3),
  ADD COLUMN "whatsappMessageId" TEXT,
  ADD COLUMN "paidAt" TIMESTAMP(3),
  ADD COLUMN "cancelledAt" TIMESTAMP(3);

ALTER TABLE "PlatformSettings"
  ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'INR',
  ADD COLUMN "supportEmail" TEXT NOT NULL DEFAULT 'support@astroconnect.in',
  ADD COLUMN "supportPhone" TEXT NOT NULL DEFAULT '+91 80000 00000',
  ADD COLUMN "responseSlaHours" INTEGER NOT NULL DEFAULT 24,
  ADD COLUMN "faqUrl" TEXT NOT NULL DEFAULT 'https://astroconnect.in/faq',
  ADD COLUMN "callAcceptTimeoutSec" INTEGER NOT NULL DEFAULT 45,
  ADD COLUMN "lowBalanceWarnMinutes" INTEGER NOT NULL DEFAULT 2,
  ADD COLUMN "minRechargeAmount" DOUBLE PRECISION NOT NULL DEFAULT 50;

CREATE TABLE "OtpVerification" (
  "id" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "purpose" "OtpPurpose" NOT NULL DEFAULT 'LOGIN',
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "consumedAt" TIMESTAMP(3),
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OtpVerification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RefreshSession" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "principalId" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "userId" TEXT,
  "astrologerId" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RefreshSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeviceToken" (
  "id" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "principalId" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "platform" "DevicePlatform" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DeviceToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AstrologerDocument" (
  "id" TEXT NOT NULL,
  "astrologerId" TEXT NOT NULL,
  "type" "DocumentType" NOT NULL,
  "url" TEXT NOT NULL,
  "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "AstrologerDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AstrologerAvailabilitySlot" (
  "id" TEXT NOT NULL,
  "astrologerId" TEXT NOT NULL,
  "day" INTEGER NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AstrologerAvailabilitySlot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FavoriteAstrologer" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "astrologerId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FavoriteAstrologer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ConsultationEvent" (
  "id" TEXT NOT NULL,
  "consultationId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConsultationEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChatMessage" (
  "id" TEXT NOT NULL,
  "consultationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "senderRole" "Role" NOT NULL,
  "body" TEXT NOT NULL,
  "type" "MessageType" NOT NULL DEFAULT 'TEXT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CallSession" (
  "id" TEXT NOT NULL,
  "consultationId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'mock',
  "providerCallId" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMP(3),
  "endReason" "CallEndReason",
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CallSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentOrder" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "principalId" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "purpose" "PaymentPurpose" NOT NULL,
  "provider" "PaymentProvider" NOT NULL DEFAULT 'MOCK',
  "amount" DOUBLE PRECISION NOT NULL,
  "gstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "total" DOUBLE PRECISION NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
  "providerOrderId" TEXT,
  "providerReference" TEXT,
  "idempotencyKey" TEXT,
  "referenceId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "confirmedAt" TIMESTAMP(3),
  CONSTRAINT "PaymentOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentWebhookEvent" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "signatureValid" BOOLEAN NOT NULL DEFAULT false,
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "principalId" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "data" JSONB,
  "read" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupportTicket" (
  "id" TEXT NOT NULL,
  "principalId" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "category" TEXT,
  "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupportMessage" (
  "id" TEXT NOT NULL,
  "ticketId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "senderRole" "Role" NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Remedy" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "type" "RemedyType" NOT NULL DEFAULT 'FREE',
  "isFree" BOOLEAN NOT NULL DEFAULT true,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Remedy_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Payout" (
  "id" TEXT NOT NULL,
  "astrologerId" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
  "method" TEXT,
  "reference" TEXT,
  "periodFrom" TIMESTAMP(3) NOT NULL,
  "periodTo" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "paidAt" TIMESTAMP(3),
  CONSTRAINT "Payout_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "actorRole" "Role",
  "action" TEXT NOT NULL,
  "targetType" TEXT,
  "targetId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KundaliRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KundaliRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_status_createdAt_idx" ON "User"("status", "createdAt");
CREATE UNIQUE INDEX "Astrologer_expertId_key" ON "Astrologer"("expertId");
CREATE INDEX "Astrologer_status_isOnline_priorityScore_idx" ON "Astrologer"("status", "isOnline", "priorityScore");
CREATE INDEX "WalletLedger_userId_createdAt_idx" ON "WalletLedger"("userId", "createdAt");
CREATE INDEX "WalletLedger_sourceType_sourceId_idx" ON "WalletLedger"("sourceType", "sourceId");
CREATE UNIQUE INDEX "WalletLedger_idempotencyKey_key" ON "WalletLedger"("idempotencyKey");
CREATE INDEX "Consultation_userId_createdAt_idx" ON "Consultation"("userId", "createdAt");
CREATE INDEX "Consultation_astrologerId_status_createdAt_idx" ON "Consultation"("astrologerId", "status", "createdAt");
CREATE INDEX "Consultation_status_requestedAt_idx" ON "Consultation"("status", "requestedAt");
CREATE INDEX "RemedyQuotation_userId_createdAt_idx" ON "RemedyQuotation"("userId", "createdAt");
CREATE INDEX "RemedyQuotation_astrologerId_createdAt_idx" ON "RemedyQuotation"("astrologerId", "createdAt");
CREATE UNIQUE INDEX "OtpVerification_requestId_key" ON "OtpVerification"("requestId");
CREATE INDEX "OtpVerification_mobile_role_purpose_createdAt_idx" ON "OtpVerification"("mobile", "role", "purpose", "createdAt");
CREATE INDEX "OtpVerification_expiresAt_idx" ON "OtpVerification"("expiresAt");
CREATE UNIQUE INDEX "RefreshSession_tokenHash_key" ON "RefreshSession"("tokenHash");
CREATE INDEX "RefreshSession_principalId_role_idx" ON "RefreshSession"("principalId", "role");
CREATE INDEX "RefreshSession_expiresAt_idx" ON "RefreshSession"("expiresAt");
CREATE UNIQUE INDEX "DeviceToken_token_key" ON "DeviceToken"("token");
CREATE INDEX "DeviceToken_principalId_role_idx" ON "DeviceToken"("principalId", "role");
CREATE INDEX "AstrologerDocument_astrologerId_status_idx" ON "AstrologerDocument"("astrologerId", "status");
CREATE INDEX "AstrologerAvailabilitySlot_astrologerId_day_idx" ON "AstrologerAvailabilitySlot"("astrologerId", "day");
CREATE UNIQUE INDEX "FavoriteAstrologer_userId_astrologerId_key" ON "FavoriteAstrologer"("userId", "astrologerId");
CREATE INDEX "ConsultationEvent_consultationId_createdAt_idx" ON "ConsultationEvent"("consultationId", "createdAt");
CREATE INDEX "ChatMessage_consultationId_createdAt_idx" ON "ChatMessage"("consultationId", "createdAt");
CREATE INDEX "CallSession_consultationId_startedAt_idx" ON "CallSession"("consultationId", "startedAt");
CREATE UNIQUE INDEX "PaymentOrder_providerOrderId_key" ON "PaymentOrder"("providerOrderId");
CREATE UNIQUE INDEX "PaymentOrder_idempotencyKey_key" ON "PaymentOrder"("idempotencyKey");
CREATE INDEX "PaymentOrder_principalId_createdAt_idx" ON "PaymentOrder"("principalId", "createdAt");
CREATE INDEX "PaymentOrder_purpose_status_createdAt_idx" ON "PaymentOrder"("purpose", "status", "createdAt");
CREATE UNIQUE INDEX "PaymentWebhookEvent_eventId_key" ON "PaymentWebhookEvent"("eventId");
CREATE INDEX "PaymentWebhookEvent_provider_createdAt_idx" ON "PaymentWebhookEvent"("provider", "createdAt");
CREATE INDEX "Notification_principalId_role_read_createdAt_idx" ON "Notification"("principalId", "role", "read", "createdAt");
CREATE INDEX "SupportTicket_principalId_createdAt_idx" ON "SupportTicket"("principalId", "createdAt");
CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");
CREATE INDEX "SupportMessage_ticketId_createdAt_idx" ON "SupportMessage"("ticketId", "createdAt");
CREATE INDEX "Remedy_type_active_idx" ON "Remedy"("type", "active");
CREATE INDEX "Payout_astrologerId_createdAt_idx" ON "Payout"("astrologerId", "createdAt");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
CREATE UNIQUE INDEX "KundaliRecord_userId_key" ON "KundaliRecord"("userId");

ALTER TABLE "RefreshSession" ADD CONSTRAINT "RefreshSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RefreshSession" ADD CONSTRAINT "RefreshSession_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AstrologerDocument" ADD CONSTRAINT "AstrologerDocument_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AstrologerAvailabilitySlot" ADD CONSTRAINT "AstrologerAvailabilitySlot_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FavoriteAstrologer" ADD CONSTRAINT "FavoriteAstrologer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FavoriteAstrologer" ADD CONSTRAINT "FavoriteAstrologer_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConsultationEvent" ADD CONSTRAINT "ConsultationEvent_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "Consultation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "Consultation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CallSession" ADD CONSTRAINT "CallSession_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "Consultation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentOrder" ADD CONSTRAINT "PaymentOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KundaliRecord" ADD CONSTRAINT "KundaliRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payout" ADD CONSTRAINT "Payout_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
