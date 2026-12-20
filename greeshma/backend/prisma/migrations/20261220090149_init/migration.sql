-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ASTROLOGER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AstrologerLevel" AS ENUM ('ASSOCIATE', 'SENIOR', 'EXPERT');

-- CreateEnum
CREATE TYPE "AstrologerStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ConsultationMode" AS ENUM ('AUDIO', 'CHAT', 'VIDEO');

-- CreateEnum
CREATE TYPE "ConsultationStatus" AS ENUM ('RINGING', 'ACTIVE', 'COMPLETED', 'MISSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "LedgerType" AS ENUM ('RECHARGE', 'CONSULTATION_DEBIT', 'ASTROLOGER_CREDIT', 'FIRST_CALL_BONUS', 'REFUND');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('PENDING', 'SENT_WHATSAPP', 'PAID');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "name" TEXT,
    "dob" TEXT,
    "birthTime" TEXT,
    "birthPlace" TEXT,
    "gender" TEXT,
    "kundaliJson" JSONB,
    "shaniDetails" JSONB,
    "walletBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isNewUserOffer" BOOLEAN NOT NULL DEFAULT true,
    "isSpecialVideo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Astrologer" (
    "id" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "experienceYears" INTEGER NOT NULL DEFAULT 1,
    "languages" TEXT[] DEFAULT ARRAY['English', 'Hindi']::TEXT[],
    "specialities" TEXT[] DEFAULT ARRAY['Vedic', 'Kundali']::TEXT[],
    "level" "AstrologerLevel" NOT NULL DEFAULT 'ASSOCIATE',
    "status" "AstrologerStatus" NOT NULL DEFAULT 'PENDING',
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "totalCalls" INTEGER NOT NULL DEFAULT 0,
    "avgCallMinutes" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "priorityScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "audioEnabled" BOOLEAN NOT NULL DEFAULT true,
    "chatEnabled" BOOLEAN NOT NULL DEFAULT true,
    "videoEnabled" BOOLEAN NOT NULL DEFAULT false,
    "isFirstCallDone" BOOLEAN NOT NULL DEFAULT false,
    "bankOrUpi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Astrologer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WalletLedger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "LedgerType" NOT NULL,
    "baseAmount" DOUBLE PRECISION NOT NULL,
    "gstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL,
    "balanceAfter" DOUBLE PRECISION NOT NULL,
    "referenceId" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WalletLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Consultation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "astrologerId" TEXT NOT NULL,
    "mode" "ConsultationMode" NOT NULL DEFAULT 'AUDIO',
    "status" "ConsultationStatus" NOT NULL DEFAULT 'RINGING',
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "baseCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "astrologerEarning" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rating" INTEGER,
    "review" TEXT,
    "aiSummary" TEXT,
    "category" TEXT,
    "isSolved" BOOLEAN NOT NULL DEFAULT false,
    "astrologerNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Consultation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemedyQuotation" (
    "id" TEXT NOT NULL,
    "quoteCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "astrologerId" TEXT NOT NULL,
    "consultationId" TEXT,
    "poojaName" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "remedyType" TEXT NOT NULL DEFAULT 'PAID_POOJA',
    "notes" TEXT,
    "status" "QuotationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RemedyQuotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "baseRatePerMin" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "gstPercent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "platformSplitPercent" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "newUserOfferMinutes" INTEGER NOT NULL DEFAULT 5,
    "newUserOfferPrice" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "firstCallGuarantee" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "associatePayout" DOUBLE PRECISION NOT NULL DEFAULT 4,
    "seniorPayout" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "expertPayout" DOUBLE PRECISION NOT NULL DEFAULT 6,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_mobile_key" ON "User"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "Astrologer_mobile_key" ON "Astrologer"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "Astrologer_email_key" ON "Astrologer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");

-- CreateIndex
CREATE UNIQUE INDEX "RemedyQuotation_quoteCode_key" ON "RemedyQuotation"("quoteCode");

-- AddForeignKey
ALTER TABLE "WalletLedger" ADD CONSTRAINT "WalletLedger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consultation" ADD CONSTRAINT "Consultation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consultation" ADD CONSTRAINT "Consultation_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemedyQuotation" ADD CONSTRAINT "RemedyQuotation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemedyQuotation" ADD CONSTRAINT "RemedyQuotation_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "Astrologer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemedyQuotation" ADD CONSTRAINT "RemedyQuotation_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "Consultation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
