-- AlterTable
ALTER TABLE "smtp_message" ADD COLUMN "next_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "smtp_message_status_next_attempt_at_idx" ON "smtp_message"("status", "next_attempt_at");
