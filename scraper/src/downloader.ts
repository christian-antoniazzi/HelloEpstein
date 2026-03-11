/**
 * Downloader Module
 *
 * 1. Reads pending jobs from scrape_jobs table
 * 2. Downloads each file via HTTP
 * 3. Uploads to Supabase Storage bucket
 * 4. Creates document record in database
 * 5. Handles retries and rate limiting
 */

import { CONFIG } from './config.js';
import {
  supabase,
  getPendingJobs,
  updateScrapeJob,
  createDocument,
  updateDataSetFileCounts,
  ScrapeJob,
} from './db.js';
import {
  log,
  getStorageBucket,
  getFilenameFromUrl,
  sleep,
  withRetry,
  runWithConcurrency,
} from './utils.js';

async function downloadFile(url: string): Promise<{ buffer: Buffer; contentType: string; size: number }> {
  const response = await fetch(url, {
    headers: { 'User-Agent': CONFIG.userAgent },
    signal: AbortSignal.timeout(CONFIG.timeout),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  const buffer = Buffer.from(await response.arrayBuffer());
  return { buffer, contentType, size: buffer.length };
}

async function uploadToStorage(
  buffer: Buffer,
  bucket: string,
  storagePath: string,
  contentType: string
): Promise<string> {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error && !error.message.includes('already exists')) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
  return data.publicUrl;
}

async function processJob(job: ScrapeJob): Promise<void> {
  log('INFO', `Downloading: ${job.url}`);

  await updateScrapeJob(job.id, { status: 'downloading', attempts: job.attempts + 1 });

  try {
    const { buffer, contentType, size } = await withRetry(() => downloadFile(job.url));

    const filename = getFilenameFromUrl(job.url);
    const fileType = job.file_type || 'other';
    const bucket = getStorageBucket(fileType);
    const storagePath = `dataset-${job.data_set_id}/${filename}`;

    const storageUrl = await withRetry(() =>
      uploadToStorage(buffer, bucket, storagePath, contentType)
    );

    // Create document record
    const documentId = await createDocument({
      data_set_id: job.data_set_id,
      filename,
      original_url: job.url,
      file_type: fileType,
      file_size_bytes: size,
      page_count: null,
      storage_path: `${bucket}/${storagePath}`,
      storage_url: storageUrl,
      text_extracted: false,
      extraction_method: null,
      text_preview: null,
      download_status: 'complete',
      error_message: null,
    });

    // Mark job as complete
    await updateScrapeJob(job.id, {
      status: 'complete',
      document_id: documentId,
    });

    log('INFO', `Downloaded and stored: ${filename} (${(size / 1024).toFixed(1)} KB)`);
  } catch (err) {
    const errorMsg = (err as Error).message;
    log('ERROR', `Failed to download: ${job.url}`, { error: errorMsg });

    await updateScrapeJob(job.id, {
      status: 'failed',
      last_error: errorMsg,
    });
  }
}

export async function runDownloader(options: {
  batchSize?: number;
  maxJobs?: number;
  dataSetId?: number;
} = {}): Promise<void> {
  const { batchSize = 50, maxJobs = Infinity } = options;

  log('INFO', 'Starting downloader...');

  let totalProcessed = 0;
  let hasMore = true;

  while (hasMore && totalProcessed < maxJobs) {
    const limit = Math.min(batchSize, maxJobs - totalProcessed);
    const jobs = await getPendingJobs(limit);

    if (jobs.length === 0) {
      log('INFO', 'No more pending jobs');
      hasMore = false;
      break;
    }

    log('INFO', `Processing batch of ${jobs.length} jobs`);

    const tasks = jobs.map((job) => () => processJob(job));
    await runWithConcurrency(tasks, CONFIG.maxConcurrentDownloads);

    totalProcessed += jobs.length;

    // Update file counts for affected data sets
    const dataSetIds = [...new Set(jobs.map((j) => j.data_set_id))];
    for (const dsId of dataSetIds) {
      await updateDataSetFileCounts(dsId);
    }

    log('INFO', `Batch complete. Total processed: ${totalProcessed}`);

    if (jobs.length < limit) {
      hasMore = false;
    } else {
      await sleep(CONFIG.delayBetweenRequests);
    }
  }

  log('INFO', `Downloader complete. Total files processed: ${totalProcessed}`);
}
