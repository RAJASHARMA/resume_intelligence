import amqp, { type ConfirmChannel } from 'amqplib';

export const RESUME_QUEUE = 'resume-process';
export const DEAD_LETTER_QUEUE = 'resume-process-dead-letter';
export const OCR_QUEUE = 'resume-ocr';

let channelPromise: Promise<ConfirmChannel> | undefined;

export const getRabbitChannel = async (): Promise<ConfirmChannel> => {
  if (!channelPromise) {
    channelPromise = amqp
      .connect(
        process.env.RABBITMQ_URL ??
          'amqp://resume_user:change_me@127.0.0.1:5672',
      )
      .then(async (connection) => {
        const channel = await connection.createConfirmChannel();
        await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
        await channel.assertQueue(OCR_QUEUE, { durable: true });
        await channel.assertQueue(RESUME_QUEUE, {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': '',
            'x-dead-letter-routing-key': DEAD_LETTER_QUEUE,
          },
        });
        return channel;
      });
  }
  return channelPromise;
};

export const publishResumeJob = async (
  payload: object,
  messageId: string,
): Promise<void> => {
  const channel = await getRabbitChannel();
  channel.sendToQueue(RESUME_QUEUE, Buffer.from(JSON.stringify(payload)), {
    persistent: true,
    messageId,
    headers: { 'x-retry-count': 0 },
  });
  await channel.waitForConfirms();
};
