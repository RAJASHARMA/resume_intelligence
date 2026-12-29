import { z } from 'zod';

export const resumeDtoSchema = z.object({
  id: z.string().uuid(),
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSize: z.number().int().nonnegative(),
  candidateName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  totalExperience: z.number().nullable(),
  status: z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
  // processingStatus: z.enum(['WAITING', 'PROCESSING', 'COMPLETED', 'FAILED', 'DEAD_LETTERED']),
  // processingStep: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export const resumeListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(resumeDtoSchema),
});

export const resumeUploadResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: resumeDtoSchema,
});

export type ResumeDto = z.infer<typeof resumeDtoSchema>;
export type ResumeListResponse = z.infer<typeof resumeListResponseSchema>;
export type ResumeUploadResponse = z.infer<typeof resumeUploadResponseSchema>;
