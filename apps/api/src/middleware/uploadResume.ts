import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { extname, resolve } from 'node:path';
import multer from 'multer';
import type { RequestHandler } from 'express';

const uploadDirectory = resolve(__dirname, '../../uploads');
mkdirSync(uploadDirectory, { recursive: true });

const allowedExtensions = new Set(['.pdf', '.docx']);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (_request, file, callback) => {
      callback(
        null,
        `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
      );
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedExtensions.has(extname(file.originalname).toLowerCase())) {
      return callback(new Error('Upload a PDF or DOCX file.'));
    }
    callback(null, true);
  },
});

export const receiveResumeUpload: RequestHandler = (
  request,
  response,
  next,
) => {
  upload.single('resume')(request, response, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'Resume file must be 10 MB or smaller.'
          : 'Upload one resume file at a time.';
      return response.status(400).json({ success: false, message });
    }

    if (error instanceof Error) {
      return response.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return next();
  });
};
