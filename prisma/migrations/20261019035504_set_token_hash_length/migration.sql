/*
  Warnings:

  - You are about to alter the column `tokenHash` on the `tokens` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(64)`.

*/
-- AlterTable
ALTER TABLE "tokens" ALTER COLUMN "tokenHash" SET DATA TYPE VARCHAR(64);
