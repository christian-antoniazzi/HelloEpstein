/**
 * Text Extractor Module
 *
 * 1. Fetches PDFs from Supabase Storage
 * 2. Extracts text with pdf-parse
 * 3. Falls back to Tesseract.js OCR if text is sparse
 * 4. Stores results in extracted_text table
 * 5. Updates document metadata
 */

import pdfParse from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { CONFIG } from './config.js';
import {
  getPdfsForExtraction,
  insertExtractedText,
  updateDocument,
  Document,
} from './db.js';
import { log, sleep } from './utils.js';

async function downloadFromStorage(storageUrl: string): Promise<Buffer> {
  const response = await fetch(storageUrl, {
    headers: { 'User-Agent': CONFIG.userAgent },
    signal: AbortSignal.timeout(CONFIG.timeout),
  });

  if (!response.ok) {
    throw new Error(`Failed to download from storage: HTTP ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function extractWithPdfParse(buffer: Buffer): Promise<{ text: string; pages: number }> {
  const result = await pdfParse(buffer);
  return {
    text: result.text,
    pages: result.numpages,
  };
}

async function extractWithOcr(buffer: Buffer): Promise<{ text: string; pages: number }> {
  log('INFO', 'Falling back to OCR extraction...');

  // Convert PDF buffer to data URL for Tesseract
  const dataUrl = `data:application/pdf;base64,${buffer.toString('base64')}`;

  const { data: { text } } = await Tesseract.recognize(dataUrl, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        process.stdout.write(`\r  OCR progress: ${Math.round(m.progress * 100)}%`);
      }
    },
  });

  console.log(); // newline after progress
  return { text, pages: 1 };
}

function calculateCharsPerPage(text: string, pages: number): number {
  if (pages === 0) return 0;
  return Math.floor(text.replace(/\s+/g, ' ').trim().length / pages);
}

function splitIntoPages(text: string, totalPages: number): string[] {
  // pdf-parse doesn't give per-page text easily, so split by form feed character
  // or approximate by character count
  const pages = text.split('\f').filter((p) => p.trim().length > 0);

  if (pages.length === totalPages || pages.length > 0) {
    return pages;
  }

  // Approximate split by equal character chunks
  const chunkSize = Math.ceil(text.length / totalPages);
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }
  return chunks;
}

async function extractTextFromPdf(doc: Document): Promise<void> {
  if (!doc.storage_url) {
    log('WARN', `Document ${doc.id} has no storage URL, skipping`);
    return;
  }

  log('INFO', `Extracting text from: ${doc.filename}`);

  try {
    const buffer = await downloadFromStorage(doc.storage_url);

    let text: string;
    let pages: number;
    let method: string;

    // Try pdf-parse first
    try {
      const result = await extractWithPdfParse(buffer);
      text = result.text;
      pages = result.pages;

      const charsPerPage = calculateCharsPerPage(text, pages);

      if (charsPerPage < CONFIG.ocrFallbackThreshold) {
        log('INFO', `pdf-parse returned sparse text (${charsPerPage} chars/page), trying OCR`);
        const ocrResult = await extractWithOcr(buffer);
        text = ocrResult.text;
        pages = pages || 1;
        method = 'ocr';
      } else {
        method = 'pdf-parse';
      }
    } catch (parseError) {
      log('WARN', `pdf-parse failed, trying OCR: ${(parseError as Error).message}`);
      const ocrResult = await extractWithOcr(buffer);
      text = ocrResult.text;
      pages = 1;
      method = 'ocr';
    }

    if (!text || text.trim().length === 0) {
      log('WARN', `No text extracted from ${doc.filename}`);
      await updateDocument(doc.id, {
        text_extracted: true,
        extraction_method: method,
        text_preview: null,
        page_count: pages,
      });
      return;
    }

    // Split text into pages and store
    const pageTexts = splitIntoPages(text, pages);
    for (let i = 0; i < pageTexts.length; i++) {
      const pageText = pageTexts[i].trim();
      if (pageText.length > 0) {
        await insertExtractedText(doc.id, i + 1, pageText);
      }
    }

    // Generate preview (first 500 chars)
    const preview = text.trim().slice(0, 500).replace(/\s+/g, ' ');

    await updateDocument(doc.id, {
      text_extracted: true,
      extraction_method: method,
      text_preview: preview,
      page_count: pages,
    });

    log('INFO', `Extracted ${pageTexts.length} pages via ${method} from: ${doc.filename}`);
  } catch (err) {
    log('ERROR', `Failed to extract text from ${doc.filename}`, { error: (err as Error).message });
    await updateDocument(doc.id, {
      error_message: `Text extraction failed: ${(err as Error).message}`,
    });
  }
}

export async function runExtractor(options: { batchSize?: number } = {}): Promise<void> {
  const { batchSize = 20 } = options;

  log('INFO', 'Starting text extractor...');

  let totalProcessed = 0;
  let hasMore = true;

  while (hasMore) {
    const docs = await getPdfsForExtraction(batchSize);

    if (docs.length === 0) {
      log('INFO', 'No more PDFs to extract');
      hasMore = false;
      break;
    }

    log('INFO', `Processing batch of ${docs.length} PDFs`);

    for (const doc of docs) {
      await extractTextFromPdf(doc);
      totalProcessed++;
      await sleep(500);
    }

    log('INFO', `Batch complete. Total extracted: ${totalProcessed}`);

    if (docs.length < batchSize) {
      hasMore = false;
    }
  }

  log('INFO', `Extractor complete. Total PDFs processed: ${totalProcessed}`);
}
