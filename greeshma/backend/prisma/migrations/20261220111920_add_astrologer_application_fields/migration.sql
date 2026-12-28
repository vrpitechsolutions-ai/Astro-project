-- AlterTable
ALTER TABLE "Astrologer"
ADD COLUMN "certificates" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "termsAccepted" BOOLEAN NOT NULL DEFAULT false;