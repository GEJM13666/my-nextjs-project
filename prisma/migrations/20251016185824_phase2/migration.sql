/*
  Warnings:

  - The `status` column on the `Application` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING_REVIEW', 'INCOMPLETE', 'NOT_PROCESSED', 'PHASE_TWO_ELIGIBLE', 'PHASE_TWO_CONFIRMED', 'PHASE_TWO_WAIVED', 'PHASE_TWO_PENDING_DOCUMENTS', 'PHASE_TWO_DOCUMENTS_INCOMPLETE', 'PHASE_TWO_WAITING_LIST');

-- AlterTable
ALTER TABLE "Application" DROP COLUMN "status",
ADD COLUMN     "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING_REVIEW';

-- DropEnum
DROP TYPE "public"."ApplicationStatus_new";
