-- CreateTable
CREATE TABLE "SmtpConfigurationTest" (
    "id" UUID NOT NULL,
    "smtp_configuration_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error" TEXT,

    CONSTRAINT "SmtpConfigurationTest_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SmtpConfigurationTest" ADD CONSTRAINT "SmtpConfigurationTest_smtp_configuration_id_fkey" FOREIGN KEY ("smtp_configuration_id") REFERENCES "smtp_configuration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
