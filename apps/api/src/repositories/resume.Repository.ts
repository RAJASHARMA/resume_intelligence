import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const createResume = (data: {
  userId: string;
  originalFileName: string;
  storedFileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
}) => prisma.resume.create({ data });

export const findResumesByUserId = (userId: string) =>
  prisma.resume.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { processingJobs: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });

export const createResumeProcessingJob = (resumeId: string, name: string) =>
  prisma.processingJob.create({ data: { resumeId, name } });

export const setResumeProcessingQueueJob = (id: string, queueJobId: string) =>
  prisma.processingJob.update({ where: { id }, data: { queueJobId } });

export const updateProcessingJob = (
  id: string,
  data: {
    status?:
      'WAITING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'DEAD_LETTERED';
    error?: string | null;
    startedAt?: Date;
    completedAt?: Date;
    attempts?: number;
  },
) => prisma.processingJob.update({ where: { id }, data });

export const updateResumeProcessing = (
  id: string,
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED',
  rawText?: string,
) =>
  prisma.resume.update({
    where: { id },
    data: { status, ...(rawText === undefined ? {} : { rawText }) },
  });

export const markResumeProcessingCompleted = (
  resumeId: string,
  processingJobId: string,
  rawText: string,
) =>
  prisma.$transaction([
    prisma.resume.update({
      where: { id: resumeId },
      data: { status: 'COMPLETED', rawText },
    }),
    prisma.processingJob.update({
      where: { id: processingJobId },
      data: { status: 'COMPLETED', completedAt: new Date() },
    }),
  ]);
