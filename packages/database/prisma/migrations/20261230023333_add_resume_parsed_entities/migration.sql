-- CreateTable
CREATE TABLE "resume_skills" (
    "id" UUID NOT NULL,
    "resume_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_education" (
    "id" UUID NOT NULL,
    "resume_id" UUID NOT NULL,
    "institution" TEXT,
    "degree" TEXT,
    "field_of_study" TEXT,
    "start_year" INTEGER,
    "end_year" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_education_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_experiences" (
    "id" UUID NOT NULL,
    "resume_id" UUID NOT NULL,
    "company" TEXT,
    "job_title" TEXT,
    "description" TEXT,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_experiences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "resume_skills_normalized_name_idx" ON "resume_skills"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "resume_skills_resume_id_normalized_name_key" ON "resume_skills"("resume_id", "normalized_name");

-- CreateIndex
CREATE INDEX "resume_education_institution_idx" ON "resume_education"("institution");

-- CreateIndex
CREATE INDEX "resume_experiences_company_idx" ON "resume_experiences"("company");

-- AddForeignKey
ALTER TABLE "resume_skills" ADD CONSTRAINT "resume_skills_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_education" ADD CONSTRAINT "resume_education_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_experiences" ADD CONSTRAINT "resume_experiences_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
