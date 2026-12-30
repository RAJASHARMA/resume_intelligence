ALTER TYPE "ProcessingStatus" RENAME TO "ProcessingStatus_old";
CREATE TYPE "ProcessingStatus" AS ENUM ('WAITING', 'PROCESSING', 'COMPLETED', 'FAILED', 'DEAD_LETTERED');
ALTER TABLE "processing_jobs" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "processing_jobs" ALTER COLUMN "status" TYPE "ProcessingStatus" USING (
  CASE "status"::text WHEN 'EXTRACTING_TEXT' THEN 'PROCESSING' WHEN 'METADATA_EXTRACTED' THEN 'PROCESSING' WHEN 'JOB_MATCHED' THEN 'PROCESSING' ELSE "status"::text END
)::"ProcessingStatus";
ALTER TABLE "processing_jobs" ALTER COLUMN "status" SET DEFAULT 'WAITING';
DROP TYPE "ProcessingStatus_old";
ALTER TABLE "processing_jobs" ADD COLUMN "name" VARCHAR(100) NOT NULL DEFAULT 'resume-process';
ALTER TABLE "processing_jobs" ALTER COLUMN "name" DROP DEFAULT;
