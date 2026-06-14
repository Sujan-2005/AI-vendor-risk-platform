import fs from 'fs';
import pdfParse from 'pdf-parse';
import { createWorker } from 'tesseract.js';
import path from 'path';

export const extractTextFromFile = async (filePath, mimeType) => {
  const ext = path.extname(filePath).toLowerCase();

  try {
    if (ext === '.pdf') {
      return await extractTextFromPdf(filePath);
    } else if (['.png', '.jpg', '.jpeg'].includes(ext)) {
      return await extractTextFromImage(filePath);
    } else if (ext === '.docx') {
      // Simplistic fallback for DOCX text reading, or read as text
      return `[DOCX Document Content] File: ${path.basename(filePath)}`;
    } else {
      // Fallback read as raw text
      const buffer = fs.readFileSync(filePath);
      return buffer.toString('utf-8');
    }
  } catch (error) {
    console.error(`[OCR Service Error] Failed to process ${filePath}: ${error.message}`);
    throw new Error(`Text extraction failed: ${error.message}`);
  }
};

const extractTextFromPdf = async (filePath) => {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  
  if (data.text && data.text.trim().length > 50) {
    return data.text;
  }
  
  // If text is too short, it might be a scanned PDF
  return `[Scanned PDF - Text Not Searchable] Metadata Pages: ${data.numpages}`;
};

const extractTextFromImage = async (filePath) => {
  // Perform OCR using Tesseract.js
  let worker;
  try {
    worker = await createWorker('eng');
    const { data: { text } } = await worker.recognize(filePath);
    return text;
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
};
