-- CreateEnum
CREATE TYPE "smtp_message_status" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "smtp_message" (
    "id" UUID NOT NULL,
    "configuration_id" UUID NOT NULL,
    "status" "smtp_message_status" NOT NULL DEFAULT 'PENDING',
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduled_at" TIMESTAMP(3),

    CONSTRAINT "smtp_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smtp_message_attempt" (
    "id" UUID NOT NULL,
    "message_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error" TEXT,

    CONSTRAINT "smtp_message_attempt_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "smtp_message" ADD CONSTRAINT "smtp_message_configuration_id_fkey" FOREIGN KEY ("configuration_id") REFERENCES "smtp_configuration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smtp_message_attempt" ADD CONSTRAINT "smtp_message_attempt_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "smtp_message"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
