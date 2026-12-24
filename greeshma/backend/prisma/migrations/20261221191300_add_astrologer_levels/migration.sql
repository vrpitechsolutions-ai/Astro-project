CREATE TABLE "Level" (
  "id" TEXT NOT NULL,
  "code" "AstrologerLevel" NOT NULL,
  "name" TEXT NOT NULL,
  "rank" INTEGER NOT NULL,
  "payoutPerMin" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "minCalls" INTEGER NOT NULL DEFAULT 0,
  "minRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Level_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Level_code_key" ON "Level"("code");
CREATE UNIQUE INDEX "Level_rank_key" ON "Level"("rank");

ALTER TABLE "PlatformSettings"
  ADD COLUMN IF NOT EXISTS "seniorMinCalls" INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS "seniorMinRating" DOUBLE PRECISION NOT NULL DEFAULT 4.3,
  ADD COLUMN IF NOT EXISTS "expertMinCalls" INTEGER NOT NULL DEFAULT 500,
  ADD COLUMN IF NOT EXISTS "expertMinRating" DOUBLE PRECISION NOT NULL DEFAULT 4.6;

INSERT INTO "Level" ("id", "code", "name", "rank", "payoutPerMin", "minCalls", "minRating", "updatedAt")
SELECT 'level-associate', 'ASSOCIATE'::"AstrologerLevel", 'Associate', 0,
       COALESCE(MAX("associatePayout"), 4), 0, 0, CURRENT_TIMESTAMP
FROM "PlatformSettings"
UNION ALL
SELECT 'level-senior', 'SENIOR'::"AstrologerLevel", 'Senior', 1,
       COALESCE(MAX("seniorPayout"), 5),
       COALESCE(MAX("seniorMinCalls"), 100),
       COALESCE(MAX("seniorMinRating"), 4.3),
       CURRENT_TIMESTAMP
FROM "PlatformSettings"
UNION ALL
SELECT 'level-expert', 'EXPERT'::"AstrologerLevel", 'Expert', 2,
       COALESCE(MAX("expertPayout"), 6),
       COALESCE(MAX("expertMinCalls"), 500),
       COALESCE(MAX("expertMinRating"), 4.6),
       CURRENT_TIMESTAMP
FROM "PlatformSettings";

ALTER TABLE "PlatformSettings"
  DROP COLUMN IF EXISTS "associatePayout",
  DROP COLUMN IF EXISTS "seniorPayout",
  DROP COLUMN IF EXISTS "expertPayout",
  DROP COLUMN IF EXISTS "seniorMinCalls",
  DROP COLUMN IF EXISTS "seniorMinRating",
  DROP COLUMN IF EXISTS "expertMinCalls",
  DROP COLUMN IF EXISTS "expertMinRating";
