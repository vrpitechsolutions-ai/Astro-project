/*
  Warnings:

  - You are about to drop the column `uid` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - The required column `userId` was added to the `users` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- DropIndex
DROP INDEX "users_uid_key";

-- AlterTable
ALTER TABLE "users"
RENAME COLUMN "uid" TO "userId";

-- CreateIndex
CREATE UNIQUE INDEX "users_userId_key" ON "users"("userId");
