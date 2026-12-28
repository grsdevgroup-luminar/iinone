-- AlterTable
ALTER TABLE "CertificationBody" ADD COLUMN     "logoData" BYTEA,
ADD COLUMN     "logoMime" TEXT NOT NULL DEFAULT '';
