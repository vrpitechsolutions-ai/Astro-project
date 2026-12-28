ALTER TABLE "PlatformSettings"
ADD COLUMN "promotionRequiresApproval" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Astrologer"
ADD COLUMN "pendingLevel" "AstrologerLevel",
ADD COLUMN "rejectedPromotionLevel" "AstrologerLevel";
