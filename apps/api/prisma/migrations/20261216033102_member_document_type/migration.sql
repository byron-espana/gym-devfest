-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('CEDULA', 'PASSPORT');

-- AlterTable
ALTER TABLE "members" ADD COLUMN     "document_type" "DocumentType" NOT NULL DEFAULT 'CEDULA';
