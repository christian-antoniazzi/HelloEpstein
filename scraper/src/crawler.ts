/**
 * Crawler Module
 *
 * Uses Playwright to:
 * 1. Navigate DOJ data set pages
 * 2. Handle the JavaScript age gate modal
 * 3. Extract all file download links
 * 4. Handle pagination
 * 5. Store discovered URLs in scrape_jobs table
 */

import { chromium } from 'playwright';
import * as cheerio from 'cheerio';
import fs from 'fs/promises';
import path from 'path';
import { CONFIG } from './config.js';
import { supabase, getAllDataSets, upsertScrapeJob, updateDataSetStatus } from './db.js';
import { log, detectFileType, sleep } from './utils.js';

const DOJ_BASE = 'https://www.justice.gov';

interface DiscoveredFile {
  url: string;
  fileType: string;
  dataSetId: number;
}

async function dismissAgeGate(page: import('playwright').Page): Promise<void> {
  try {
    // Wait for the age gate modal to appear
    await page.waitForSelector('button:has-text("Yes"), input[value="Yes"], [class*="age-gate"] button', {
      timeout: 5000,
    });
    // Click the "Yes" button to confirm age
    const yesButton = await page.$('button:has-text("Yes")') ||
      await page.$('input[value="Yes"]') ||
      await page.$('[class*="age-gate"] button');
    if (yesButton) {
      await yesButton.click();
      await page.waitForLoadState('networkidle');
      log('INFO', 'Age gate dismissed');
    }
  } catch {
    // Modal may not appear on every page — that's fine
    log('INFO', 'No age gate detected (or already dismissed)');
  }
}

async function extractFileLinks(
  page: import('playwright').Page,
  dataSetId: number
): Promise<DiscoveredFile[]> {
  const content = await page.content();
  const $ = cheerio.load(content);
  const files: DiscoveredFile[] = [];

  // Extract all anchor tags with href attributes pointing to files
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const fullUrl = href.startsWith('http') ? href : `${DOJ_BASE}${href}`;

    // Filter for downloadable file extensions
    const fileExt = path.extname(href.split('?')[0]).toLowerCase();
    const downloadableExts = [
      '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp',
      '.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm', '.mpeg', '.mpg',
      '.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a',
      '.doc', '.docx', '.xls', '.xlsx', '.zip',
    ];

    if (downloadableExts.includes(fileExt)) {
      files.push({
        url: fullUrl,
        fileType: detectFileType(fullUrl),
        dataSetId,
      });
    }
  });

  return files;
}

async function getNextPageUrl(page: import('playwright').Page): Promise<string | null> {
  const content = await page.content();
  const $ = cheerio.load(content);

  // Look for pagination links
  const nextLink = $('a:has-text("Next"), a[rel="next"], .pager__item--next a, [class*="next"] a')
    .first()
    .attr('href');

  if (nextLink) {
    return nextLink.startsWith('http') ? nextLink : `${DOJ_BASE}${nextLink}`;
  }

  return null;
}

async function crawlDataSetPage(
  page: import('playwright').Page,
  url: string,
  dataSetId: number
): Promise<DiscoveredFile[]> {
  const allFiles: DiscoveredFile[] = [];
  let currentUrl: string | null = url;
  let pageNum = 1;

  while (currentUrl) {
    log('INFO', `Crawling page ${pageNum}`, { url: currentUrl, dataSetId });

    await page.goto(currentUrl, { waitUntil: 'networkidle', timeout: CONFIG.timeout });
    await dismissAgeGate(page);

    // Wait for content to load
    await page.waitForLoadState('domcontentloaded');
    await sleep(1000);

    const files = await extractFileLinks(page, dataSetId);
    log('INFO', `Found ${files.length} files on page ${pageNum}`, { dataSetId });
    allFiles.push(...files);

    const nextUrl = await getNextPageUrl(page);
    currentUrl = nextUrl;
    pageNum++;

    if (currentUrl) {
      await sleep(CONFIG.delayBetweenRequests);
    }
  }

  return allFiles;
}

export async function crawlAllDataSets(targetSetIds?: number[]): Promise<void> {
  log('INFO', 'Starting crawler...');

  const dataSets = await getAllDataSets();
  const setsToProcess = targetSetIds
    ? dataSets.filter((ds) => targetSetIds.includes(ds.id))
    : dataSets;

  log('INFO', `Processing ${setsToProcess.length} data sets`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    userAgent: CONFIG.userAgent,
    viewport: { width: 1280, height: 720 },
  });

  const allDiscoveredUrls: DiscoveredFile[] = [];

  try {
    for (const dataSet of setsToProcess) {
      log('INFO', `Crawling data set: ${dataSet.name}`, { id: dataSet.id, url: dataSet.source_url });

      await updateDataSetStatus(dataSet.id, 'crawling');

      const page = await context.newPage();

      try {
        const files = await crawlDataSetPage(page, dataSet.source_url, dataSet.id);

        // Insert all discovered URLs into scrape_jobs
        log('INFO', `Inserting ${files.length} jobs for data set ${dataSet.id}`);
        for (const file of files) {
          await upsertScrapeJob({
            data_set_id: file.dataSetId,
            url: file.url,
            file_type: file.fileType,
          });
          allDiscoveredUrls.push(file);
        }

        // Update data set file count
        const { error } = await supabase
          .from('data_sets')
          .update({
            total_files: files.length,
            scrape_status: 'downloading',
            updated_at: new Date().toISOString(),
          })
          .eq('id', dataSet.id);

        if (error) log('WARN', `Failed to update data set ${dataSet.id}: ${error.message}`);

        log('INFO', `Completed crawl for data set ${dataSet.id}: ${files.length} files found`);
      } catch (err) {
        log('ERROR', `Failed to crawl data set ${dataSet.id}`, { error: (err as Error).message });
        await updateDataSetStatus(dataSet.id, 'error');
      } finally {
        await page.close();
      }

      await sleep(CONFIG.delayBetweenRequests * 2);
    }
  } finally {
    await browser.close();
  }

  // Save discovered URLs to JSON for reference
  const outputPath = path.join(process.cwd(), 'discovered-urls.json');
  await fs.writeFile(outputPath, JSON.stringify(allDiscoveredUrls, null, 2));
  log('INFO', `Saved ${allDiscoveredUrls.length} discovered URLs to ${outputPath}`);
}
