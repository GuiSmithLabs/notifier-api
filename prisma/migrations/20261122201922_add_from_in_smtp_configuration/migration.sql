-- AlterTable
ALTER TABLE "smtp_configuration" ADD COLUMN     "fromEmail" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "fromName" TEXT NOT NULL DEFAULT '';
