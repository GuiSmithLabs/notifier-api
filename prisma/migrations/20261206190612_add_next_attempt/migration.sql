/*
  Warnings:

  - The values [PROCESSING] on the enum `smtp_message_status` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "smtp_message_status_new" AS ENUM ('PENDING', 'SENT', 'FAILED');
ALTER TABLE "public"."smtp_message" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "smtp_message" ALTER COLUMN "status" TYPE "smtp_message_status_new" USING ("status"::text::"smtp_message_status_new");
ALTER TYPE "smtp_message_status" RENAME TO "smtp_message_status_old";
ALTER TYPE "smtp_message_status_new" RENAME TO "smtp_message_status";
DROP TYPE "public"."smtp_message_status_old";
ALTER TABLE "smtp_message" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;
