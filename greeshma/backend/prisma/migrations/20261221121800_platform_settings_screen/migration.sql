ALTER TABLE "PlatformSettings"
ADD COLUMN "rateIsGstInclusive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "firstCallGuaranteeMinutes" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN "lowBalanceWarningSeconds" INTEGER NOT NULL DEFAULT 240;
