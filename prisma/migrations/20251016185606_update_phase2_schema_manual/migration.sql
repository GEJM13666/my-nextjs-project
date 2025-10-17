/*
  Warnings:

  - The values [VERIFIED,WAIVED,WAITING_LIST] on the enum `ApplicationStatus` will be removed. If these variants are still used in the database, this will fail.
  - Changed the type of `documentType` on the `Document` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "EnrollmentType" AS ENUM ('MAIN_ROUND', 'RESERVE_ROUND');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('EXAM_CONFIRMATION', 'PAYMENT_SLIP', 'CONFIRMATION_OF_RIGHTS', 'ENROLLMENT_FORM', 'TRANSCRIPT', 'PHOTO');

-- CreateEnum
CREATE TYPE "DocumentVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
BEGIN;
CREATE TYPE "ApplicationStatus_new" AS ENUM ('PENDING_REVIEW', 'INCOMPLETE', 'NOT_PROCESSED', 'PHASE_TWO_ELIGIBLE', 'PHASE_TWO_CONFIRMED', 'PHASE_TWO_WAIVED', 'PHASE_TWO_PENDING_DOCUMENTS', 'PHASE_TWO_DOCUMENTS_INCOMPLETE', 'PHASE_TWO_WAITING_LIST');

-- Add a temporary column with the new enum type
ALTER TABLE "Application" ADD COLUMN "status_temp" "ApplicationStatus_new";

-- Update the temporary column with mapped values
UPDATE "Application" SET "status_temp" = CASE "status"::text
    WHEN 'VERIFIED' THEN 'PHASE_TWO_ELIGIBLE'::"ApplicationStatus_new"
    WHEN 'WAIVED' THEN 'PHASE_TWO_WAIVED'::"ApplicationStatus_new"
    WHEN 'WAITING_LIST' THEN 'PHASE_TWO_WAITING_LIST'::"ApplicationStatus_new"
    ELSE "status"::text::"ApplicationStatus_new"
END;

-- Drop the old status column
ALTER TABLE "Application" DROP COLUMN "status";

-- Rename the temporary column to status
ALTER TABLE "Application" RENAME COLUMN "status_temp" TO "status";

-- Set the new default
ALTER TABLE "Application" ALTER COLUMN "status" SET DEFAULT 'PENDING_REVIEW';

-- Drop the old enum type
DROP TYPE "public"."ApplicationStatus";
COMMIT;

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "enrollmentType" "EnrollmentType";

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "verificationStatus" "DocumentVerificationStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "documentType_temp" "DocumentType";
UPDATE "Document" SET "documentType_temp" = "documentType"::"DocumentType";
ALTER TABLE "Document" DROP COLUMN "documentType";
ALTER TABLE "Document" RENAME COLUMN "documentType_temp" TO "documentType";
ALTER TABLE "Document" ALTER COLUMN "documentType" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Document_applicationId_documentType_key" ON "Document"("applicationId", "documentType");
