/*
  Warnings:

  - You are about to drop the `SmtpConfigurationTest` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "SmtpConfigurationTest" DROP CONSTRAINT "SmtpConfigurationTest_smtp_configuration_id_fkey";

-- DropTable
DROP TABLE "SmtpConfigurationTest";

-- CreateTable
CREATE TABLE "smtp_configuration_test" (
    "id" UUID NOT NULL,
    "smtp_configuration_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error" TEXT,

    CONSTRAINT "smtp_configuration_test_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "smtp_configuration_test" ADD CONSTRAINT "smtp_configuration_test_smtp_configuration_id_fkey" FOREIGN KEY ("smtp_configuration_id") REFERENCES "smtp_configuration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
