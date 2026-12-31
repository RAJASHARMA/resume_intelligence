import '../config/env';

import { basename, resolve } from 'node:path';

import {
  OCR_QUEUE,
  PARSER_QUEUE,
  publishQueueJob,
  startQueueWorker,
  type ResumeQueueJob,
} from '../queues/resumeQueue';
import { updateResumeProcessing } from '../repositories/resume.Repository';
import { extractResumeText } from '../services/resumeRawExtract.Service';

const extractAndSaveText = async (job: ResumeQueueJob): Promise<void> => {
  if (!job.storedFileName)
    throw new Error('OCR job is missing a stored file name.');
  const fileName = basename(job.storedFileName);
  if (!fileName) throw new Error('OCR job is missing a stored file name.');

  const filePath = resolve(__dirname, '../../uploads', fileName);
  const rawText = await extractResumeText(filePath);
  if (!rawText.trim()) throw new Error('No readable text was extracted.');

  await updateResumeProcessing(job.resumeId, 'PROCESSING', rawText);
  await publishQueueJob(PARSER_QUEUE, job);
};

void startQueueWorker({
  queue: OCR_QUEUE,
  process: extractAndSaveText,
}).catch((error: unknown) => {
  console.error('OCR worker failed to start:', error);
  process.exitCode = 1;
});
