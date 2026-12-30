import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

const executeFile = promisify(execFile);
const MINIMUM_PDF_TEXT_LENGTH = 40;
const OCR_MAX_PAGES = 20;
const OCR_RESOLUTION = 200;
const OCR_MAX_BUFFER_SIZE = 20 * 1024 * 1024;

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

export const extractResumeText = async (filePath: string): Promise<string> => {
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
