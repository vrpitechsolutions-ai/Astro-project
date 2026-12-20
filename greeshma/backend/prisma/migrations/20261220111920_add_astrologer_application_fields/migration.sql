-- AlterTable
ALTER TABLE "Astrologer" ADD COLUMN     "certificates" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "termsAccepted" BOOLEAN NOT NULL DEFAULT false;
