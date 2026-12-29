-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('WAITING', 'EXTRACTING_TEXT', 'METADATA_EXTRACTED', 'JOB_MATCHED', 'COMPLETED', 'FAILED', 'DEAD_LETTERED');

-- CreateTable
CREATE TABLE "processing_jobs" (
    "id" UUID NOT NULL,
    "resume_id" UUID NOT NULL,
    "queue_job_id" TEXT,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'WAITING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "processing_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "processing_jobs_status_created_at_idx" ON "processing_jobs"("status", "created_at");

-- AddForeignKey
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
