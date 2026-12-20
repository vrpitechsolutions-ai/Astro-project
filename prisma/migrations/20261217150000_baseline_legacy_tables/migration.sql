-- Existing legacy table: otp_challenges
CREATE TABLE "otp_challenges" (
    "id" SERIAL NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "otp_hash" TEXT NOT NULL,
    "purpose" VARCHAR(20) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_otp_challenges_phone"
ON "otp_challenges"("phone");


-- Existing legacy table: schema_migrations
CREATE TABLE "schema_migrations" (
    "id" SERIAL NOT NULL,
    "migration_name" VARCHAR(255) NOT NULL,
    "applied_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schema_migrations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "schema_migrations_migration_name_key"
ON "schema_migrations"("migration_name");