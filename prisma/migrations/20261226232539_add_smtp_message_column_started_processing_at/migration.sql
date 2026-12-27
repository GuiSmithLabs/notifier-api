-- AlterEnum
ALTER TYPE "smtp_message_status" ADD VALUE 'PROCESSING';

-- AlterTable
ALTER TABLE "smtp_message" ADD COLUMN     "started_processing_at" TIMESTAMP(3);
