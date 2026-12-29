import type { ResumeDto } from '../dtos/resume.dto';

export const toResumeDto = (resume: {
  id: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  totalExperience: { toNumber: () => number } | null;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: Date;
}): ResumeDto => ({
  id: resume.id,
  originalFileName: resume.originalFileName,
  mimeType: resume.mimeType,
  fileSize: resume.fileSize,
  candidateName: resume.candidateName,
  email: resume.email,
  phone: resume.phone,
  location: resume.location,
  totalExperience: resume.totalExperience?.toNumber() ?? null,
  status: resume.status,
  createdAt: resume.createdAt.toISOString(),
});
