import amqp, {
  type Channel,
  type ChannelModel,
  type ConfirmChannel,
  type ConsumeMessage,
} from 'amqplib';

import {
  updateProcessingJob,
  updateResumeProcessing,
} from '../repositories/resume.Repository';

export const DEAD_LETTER_QUEUE = 'resume-process-dead-letter';
export const OCR_QUEUE = 'resume-ocr';
export const PARSER_QUEUE = 'resume-parse';
export const JOB_MATCHING_QUEUE = 'resume-job-matching';
export const INSIGHT_QUEUE = 'resume-insight';

const MAX_RETRIES = 3;
const retryQueue = (queue: string): string => `${queue}-retry`;
let publisher: Promise<ConfirmChannel> | undefined;

export type ResumeQueueJob = {
  resumeId: string;
  processingJobId: string;
  userId?: string;
  storedFileName?: string;
};

type Worker<T extends ResumeQueueJob> = {
  queue: string;
  process: (job: T) => Promise<void>;
};

const connect = () =>
  amqp.connect(
    process.env.RABBITMQ_URL ?? 'amqp://resume_user:change_me@127.0.0.1:5672',
  );

export const publishQueueJob = async (
  queue: string,
  job: ResumeQueueJob,
): Promise<void> => {
  publisher ??= connect().then(async (connection) => {
    const channel = await connection.createConfirmChannel();
    await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
    for (const name of [
      OCR_QUEUE,
      PARSER_QUEUE,
      JOB_MATCHING_QUEUE,
      INSIGHT_QUEUE,
    ]) {
      await channel.assertQueue(name, { durable: true });
    }
    return channel;
  });

  const channel = await publisher;
  channel.sendToQueue(queue, Buffer.from(JSON.stringify(job)), {
    persistent: true,
    messageId: job.processingJobId,
    headers: { 'x-retry-count': 0 },
  });
  await channel.waitForConfirms();
};

export const publishResumeJob = (job: ResumeQueueJob): Promise<void> =>
  publishQueueJob(OCR_QUEUE, job);

const messageError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const deadLetter = (
  channel: Channel,
  message: ConsumeMessage,
  error: string,
) => {
  channel.sendToQueue(DEAD_LETTER_QUEUE, message.content, {
    persistent: true,
    messageId: message.properties.messageId,
    headers: { ...message.properties.headers, 'x-error': error },
  });
  channel.ack(message);
};

const retryLater = (
  channel: Channel,
  queue: string,
  message: ConsumeMessage,
  attempt: number,
) => {
  channel.sendToQueue(retryQueue(queue), message.content, {
    persistent: true,
    messageId: message.properties.messageId,
    headers: { 'x-retry-count': attempt + 1 },
    expiration: String(2000 * 2 ** attempt),
  });
  channel.ack(message);
};

const isResumeQueueJob = (value: unknown): value is ResumeQueueJob => {
  if (typeof value !== 'object' || value === null) return false;
  const job = value as Partial<ResumeQueueJob>;
  return Boolean(job.resumeId && job.processingJobId);
};

const processMessage = async <T extends ResumeQueueJob>(
  channel: Channel,
  message: ConsumeMessage,
  worker: Worker<T>,
) => {
  let job: T;
  try {
    const payload: unknown = JSON.parse(message.content.toString());
    if (!isResumeQueueJob(payload))
      throw new Error('Invalid resume job payload.');
    job = payload as T;
  } catch (error) {
    deadLetter(channel, message, messageError(error));
    return;
  }

  const attempt = Number(message.properties.headers?.['x-retry-count'] ?? 0);
  try {
    await updateResumeProcessing(job.resumeId, 'PROCESSING');
    await updateProcessingJob(job.processingJobId, {
      status: 'PROCESSING',
      startedAt: new Date(),
      attempts: attempt + 1,
      error: null,
    });
    await worker.process(job);
    channel.ack(message);
  } catch (error) {
    const reason = messageError(error);
    const failed = attempt >= MAX_RETRIES;
    await updateProcessingJob(job.processingJobId, {
      status: failed ? 'DEAD_LETTERED' : 'WAITING',
      attempts: attempt + 1,
      error: reason,
    });
    if (failed) {
      await updateResumeProcessing(job.resumeId, 'FAILED');
      deadLetter(channel, message, reason);
    } else {
      retryLater(channel, worker.queue, message, attempt);
    }
  }
};

export const startQueueWorker = async <T extends ResumeQueueJob>(
  worker: Worker<T>,
): Promise<void> => {
  const connection: ChannelModel = await connect();
  const channel = await connection.createChannel();
  await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
  await channel.assertQueue(worker.queue, { durable: true });
  await channel.assertQueue(retryQueue(worker.queue), {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': worker.queue,
    },
  });
  channel.prefetch(1);
  await channel.consume(worker.queue, (message) => {
    if (message) void processMessage(channel, message, worker);
  });

  console.log(`Consuming ${worker.queue}`);
  const shutdown = async () => {
    await channel.close();
    await connection.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
};
