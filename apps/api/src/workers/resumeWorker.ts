import '../config/env';

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import type { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import amqp from 'amqplib';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

import { DEAD_LETTER_QUEUE, RESUME_QUEUE } from '../queues/resumeQueue';
import {
  markResumeProcessingCompleted,
  updateProcessingJob,
  updateResumeProcessing,
} from '../repositories/resume.Repository';

const executeFile = promisify(execFile);
const MINIMUM_PDF_TEXT_LENGTH = 40;
const MAXIMUM_RETRIES = 3;
const OCR_MAX_PAGES = 20;
const OCR_RESOLUTION = 200;
const OCR_MAX_BUFFER_SIZE = 20 * 1024 * 1024;

type ResumeJob = {
  resumeId: string;
  processingJobId: string;
  storedFileName?: string;
  filePath?: string;
};

const extractPdfText = async (filePath: string): Promise<string> => {
  const parser = new PDFParse({ data: await readFile(filePath) });

  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
};

const convertPdfPagesToImages = async (
  filePath: string,
  outputDirectory: string,
): Promise<void> => {
  await executeFile('pdftoppm', [
    '-f',
    '1',
    '-l',
    String(OCR_MAX_PAGES),
    '-png',
    '-r',
    String(OCR_RESOLUTION),
    filePath,
    join(outputDirectory, 'page'),
  ]);
};

const listPageImages = async (directory: string): Promise<string[]> => {
  const fileNames = await readdir(directory);
  return fileNames
    .filter((fileName) => fileName.endsWith('.png'))
    .sort()
    .map((fileName) => join(directory, fileName));
};

const extractTextFromImage = async (imagePath: string): Promise<string> => {
  const { stdout } = await executeFile('tesseract', [imagePath, 'stdout'], {
    maxBuffer: OCR_MAX_BUFFER_SIZE,
  });
  return stdout;
};

const extractPdfTextWithOcr = async (filePath: string): Promise<string> => {
  const outputDirectory = await mkdtemp(join(tmpdir(), 'resume-ocr-'));

  try {
    await convertPdfPagesToImages(filePath, outputDirectory);
    const imagePaths = await listPageImages(outputDirectory);
    const pageTexts = await Promise.all(imagePaths.map(extractTextFromImage));
    return pageTexts.join('\n');
  } finally {
    await rm(outputDirectory, { recursive: true, force: true });
  }
};

const extractDocxText = async (filePath: string): Promise<string> => {
  const result = await mammoth.extractRawText({
    buffer: await readFile(filePath),
  });
  return result.value;
};

const shouldUseOcr = (text: string): boolean =>
  text.trim().length <= MINIMUM_PDF_TEXT_LENGTH;

const extractResumeText = async (filePath: string): Promise<string> => {
  const extension = extname(filePath).toLowerCase();

  if (extension === '.pdf') {
    const extractedText = await extractPdfText(filePath);
    return shouldUseOcr(extractedText)
      ? extractPdfTextWithOcr(filePath)
      : extractedText;
  }

  if (extension === '.docx') {
    return extractDocxText(filePath);
  }

  throw new Error('Unsupported resume format. Use PDF or DOCX.');
};

const findUploadedResume = (job: ResumeJob): string => {
  const fileName = basename(job.storedFileName ?? job.filePath ?? '');

  if (!fileName) {
    throw new Error('Resume job is missing a file name.');
  }

  return resolve(__dirname, '../../uploads', fileName);
};

const getRetryCount = (message: ConsumeMessage): number =>
  Number(message.properties.headers?.['x-retry-count'] ?? 0);

const setupQueues = async (channel: Channel): Promise<void> => {
  await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
  await channel.assertQueue(RESUME_QUEUE, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': DEAD_LETTER_QUEUE,
    },
  });
  channel.prefetch(1);
};

const markJobStarted = async (
  job: ResumeJob,
  retryCount: number,
): Promise<void> => {
  await updateResumeProcessing(job.resumeId, 'PROCESSING');
  await updateProcessingJob(job.processingJobId, {
    status: 'PROCESSING',
    startedAt: new Date(),
    attempts: retryCount + 1,
    error: null,
  });
};

const markJobCompleted = async (
  job: ResumeJob,
  rawText: string,
): Promise<void> => {
  await markResumeProcessingCompleted(
    job.resumeId,
    job.processingJobId,
    rawText,
  );
};

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const retryJob = (
  channel: Channel,
  message: ConsumeMessage,
  retryCount: number,
): void => {
  channel.sendToQueue(RESUME_QUEUE, message.content, {
    persistent: true,
    messageId: message.properties.messageId,
    headers: { 'x-retry-count': retryCount + 1 },
    expiration: String(2000 * 2 ** retryCount),
  });
  channel.ack(message);
};

const failJob = async (
  channel: Channel,
  message: ConsumeMessage,
  job: ResumeJob,
): Promise<void> => {
  await updateResumeProcessing(job.resumeId, 'FAILED');
  channel.reject(message, false);
};

const handleJobFailure = async (
  channel: Channel,
  message: ConsumeMessage,
  job: ResumeJob,
  retryCount: number,
  error: unknown,
): Promise<void> => {
  const finalAttempt = retryCount >= MAXIMUM_RETRIES;

  await updateProcessingJob(job.processingJobId, {
    status: finalAttempt ? 'DEAD_LETTERED' : 'WAITING',
    error: getErrorMessage(error),
    attempts: retryCount + 1,
  });

  if (finalAttempt) {
    await failJob(channel, message, job);
    return;
  }

  retryJob(channel, message, retryCount);
};

const processMessage = async (
  channel: Channel,
  message: ConsumeMessage,
): Promise<void> => {
  const job = JSON.parse(message.content.toString()) as ResumeJob;
  const retryCount = getRetryCount(message);

  try {
    await markJobStarted(job, retryCount);

    const rawText = await extractResumeText(findUploadedResume(job));
    if (!rawText.trim()) {
      throw new Error('No readable text could be extracted from this resume.');
    }

    await markJobCompleted(job, rawText);
    channel.ack(message);
  } catch (error) {
    await handleJobFailure(channel, message, job, retryCount, error);
  }
};

const registerShutdown = (connection: ChannelModel, channel: Channel): void => {
  const shutdown = async (): Promise<void> => {
    await channel.close();
    await connection.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
};

const startWorker = async (): Promise<void> => {
  const connection = await amqp.connect(
    process.env.RABBITMQ_URL ?? 'amqp://resume_user:change_me@127.0.0.1:5672',
  );
  const channel = await connection.createChannel();

  await setupQueues(channel);
  await channel.consume(RESUME_QUEUE, (message) => {
    if (message) void processMessage(channel, message);
  });

  console.log('RabbitMQ resume worker is consuming jobs');
  registerShutdown(connection, channel);
};

void startWorker().catch((error: unknown) => {
  console.error('RabbitMQ worker failed to start:', error);
  process.exitCode = 1;
});
