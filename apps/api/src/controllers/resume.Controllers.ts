import { unlink } from 'node:fs/promises';
import type { Request, Response } from 'express';

import type {
  ResumeListResponse,
  ResumeUploadResponse,
} from '../dtos/resume.dto';
import { toResumeDto } from '../mappers/resume.mapper';
import {
  createResume,
  createResumeProcessingJob,
  findResumesByUserId,
  setResumeProcessingQueueJob,
  updateResumeProcessing,
} from '../repositories/resume.Repository';
import { publishResumeJob } from '../queues/resumeQueue';

export const listResumes = async (
  request: Request,
  response: Response<ResumeListResponse | { success: false; message: string }>,
) => {
  if (!request.authUserId) {
    return response.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  try {
    const resumes = await findResumesByUserId(request.authUserId);
    return response.json({
      success: true,
      data: resumes.map(toResumeDto),
    });
  } catch (error) {
    console.error('Resume list error:', error);
    return response.status(500).json({
      success: false,
      message: 'Could not load resumes',
    });
  }
};

export const uploadResume = async (
  request: Request,
  response: Response<
    ResumeUploadResponse | { success: false; message: string }
  >,
) => {
  if (!request.authUserId) {
    return response.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  const file = request.file;
  if (!file) {
    return response.status(400).json({
      success: false,
      message: 'Choose a resume file to upload.',
    });
  }

  try {
    const resume = await createResume({
      userId: request.authUserId,
      originalFileName: file.originalname,
      storedFileName: file.filename,
      filePath: file.path,
      mimeType: file.mimetype,
      fileSize: file.size,
    });

    await updateResumeProcessing(resume.id, 'PROCESSING');
    const processingJob = await createResumeProcessingJob(
      resume.id,
      'resume-process',
    );
    await publishResumeJob(
      {
        resumeId: resume.id,
        storedFileName: resume.storedFileName,
        processingJobId: processingJob.id,
      },
      processingJob.id,
    );
    await setResumeProcessingQueueJob(processingJob.id, processingJob.id);

    return response.status(201).json({
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeDto(resume),
    });
  } catch (error) {
    await unlink(file.path).catch(() => undefined);
    console.error('Resume upload error:', error);
    return response.status(500).json({
      success: false,
      message: 'Could not save the uploaded resume:' + error,
    });
  }
};
