import path from 'path';
import { CONFIG } from './config.js';

export function log(level: 'INFO' | 'WARN' | 'ERROR', message: string, meta?: unknown): void {
  const ts = new Date().toISOString();
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
  console.log(`[${ts}] [${level}] ${message}${metaStr}`);
}

export function detectFileType(url: string): string {
  const ext = path.extname(url.split('?')[0]).toLowerCase().replace('.', '');
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff', 'webp', 'svg'];
  const videoExts = ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm', 'mpeg', 'mpg'];
  const audioExts = ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'wma'];

  if (ext === 'pdf') return 'pdf';
  if (imageExts.includes(ext)) return 'image';
  if (videoExts.includes(ext)) return 'video';
  if (audioExts.includes(ext)) return 'audio';
  if (ext) return ext;
  return 'other';
}

export function getStorageBucket(fileType: string): string {
  switch (fileType) {
    case 'pdf': return CONFIG.storageBuckets.pdf;
    case 'image': return CONFIG.storageBuckets.image;
    case 'video': return CONFIG.storageBuckets.video;
    case 'audio': return CONFIG.storageBuckets.audio;
    default: return CONFIG.storageBuckets.other;
  }
}

export function getFilenameFromUrl(url: string): string {
  const urlPath = url.split('?')[0];
  return path.basename(urlPath) || `file-${Date.now()}`;
}

export async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  attempts = CONFIG.retryAttempts,
  delayMs = CONFIG.retryDelay
): Promise<T> {
  let lastError: Error | null = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err as Error;
      if (i < attempts - 1) {
        const backoff = delayMs * Math.pow(2, i);
        log('WARN', `Attempt ${i + 1} failed, retrying in ${backoff}ms...`, { error: lastError.message });
        await sleep(backoff);
      }
    }
  }
  throw lastError;
}

export async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  concurrency: number
): Promise<T[]> {
  const results: T[] = [];
  const queue = [...tasks];
  const workers: Promise<void>[] = [];

  async function worker() {
    while (queue.length > 0) {
      const task = queue.shift();
      if (task) {
        const result = await task();
        results.push(result);
        await sleep(CONFIG.delayBetweenRequests);
      }
    }
  }

  for (let i = 0; i < concurrency; i++) {
    workers.push(worker());
  }

  await Promise.all(workers);
  return results;
}
