/*
  Warnings:

  - You are about to drop the column `phone` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `roleId` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `amount` on the `wallet_ledger` table. All the data in the column will be lost.
  - You are about to drop the `admins` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `roles` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[uid]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phoneNumber]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `gender` to the `astrologers` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deviceId` to the `sessions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deviceName` to the `sessions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `phoneNumber` to the `users` table without a default value. This is not possible if the table is not empty.
  - The required column `uid` was added to the `users` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `amountTransferred` to the `wallet_ledger` table without a default value. This is not possible if the table is not empty.
  - Added the required column `transferredBy` to the `wallet_ledger` table without a default value. This is not possible if the table is not empty.
  - Added the required column `transferredTo` to the `wallet_ledger` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `wallet_ledger` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "RoleName" AS ENUM ('USER', 'ASTROLOGER', 'ADMIN');

-- CreateEnum
CREATE TYPE "TransferParty" AS ENUM ('USER', 'ASTROLOGER', 'ADMIN', 'SYSTEM');

-- DropForeignKey
ALTER TABLE "admins" DROP CONSTRAINT "admins_userId_fkey";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_roleId_fkey";

-- DropIndex
DROP INDEX "users_phone_key";

-- AlterTable
ALTER TABLE "astrologers" ADD COLUMN     "gender" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "deviceId" INTEGER NOT NULL,
ADD COLUMN     "deviceName" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "users"
RENAME COLUMN "phone" TO "phoneNumber";

ALTER TABLE "users"
DROP COLUMN "roleId",
ADD COLUMN "roleName" "RoleName" NOT NULL DEFAULT 'USER',
ADD COLUMN "uid" UUID NOT NULL;

-- AlterTable
ALTER TABLE "wallet_ledger"
RENAME COLUMN "amount" TO "amountTransferred";

ALTER TABLE "wallet_ledger"
ADD COLUMN "transferredBy" "TransferParty" NOT NULL,
ADD COLUMN "transferredById" INTEGER,
ADD COLUMN "transferredTo" "TransferParty" NOT NULL,
ADD COLUMN "transferredToId" INTEGER,
ADD COLUMN "userId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "wallets" ADD COLUMN     "roleName" "RoleName" NOT NULL DEFAULT 'USER';

-- DropTable
DROP TABLE "admins";

-- DropTable
DROP TABLE "roles";

-- CreateIndex
CREATE INDEX "sessions_deviceId_idx" ON "sessions"("deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "users_uid_key" ON "users"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "users_phoneNumber_key" ON "users"("phoneNumber");

-- CreateIndex
CREATE INDEX "wallet_ledger_userId_idx" ON "wallet_ledger"("userId");

-- CreateIndex
CREATE INDEX "wallet_ledger_transferredById_idx" ON "wallet_ledger"("transferredById");

-- CreateIndex
CREATE INDEX "wallet_ledger_transferredToId_idx" ON "wallet_ledger"("transferredToId");

-- AddForeignKey
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_transferredById_fkey" FOREIGN KEY ("transferredById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_transferredToId_fkey" FOREIGN KEY ("transferredToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
