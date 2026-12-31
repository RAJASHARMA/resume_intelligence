import '../config/env';

import { PARSER_QUEUE, startQueueWorker } from '../queues/resumeQueue';
import {
  getResumeRawText,
  markResumeProcessingCompleted,
} from '../repositories/resume.Repository';
import { parseResumeText } from '../services/resumeParser.Service';

type ParserJob = {
  resumeId: string;
  processingJobId: string;
};

const parseSavedText = async (job: ParserJob): Promise<void> => {
  const resume = await getResumeRawText(job.resumeId);
  if (!resume?.rawText?.trim()) {
    throw new Error('Resume has no extracted raw text to parse.');
  }

  const parsed = parseResumeText(resume.rawText);
  await markResumeProcessingCompleted(
    job.resumeId,
    job.processingJobId,
    resume.rawText,
    parsed,
  );
};

void startQueueWorker({
  queue: PARSER_QUEUE,
  process: parseSavedText,
}).catch((error: unknown) => {
  console.error('Parser worker failed to start:', error);
  process.exitCode = 1;
});
