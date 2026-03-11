/**
 * Epstein Files Scraper — Main Entry Point
 *
 * Usage:
 *   npx tsx src/index.ts crawl              — Crawl all data sets
 *   npx tsx src/index.ts crawl --set=12     — Crawl a specific data set
 *   npx tsx src/index.ts download           — Download all pending files
 *   npx tsx src/index.ts extract            — Extract text from PDFs
 *   npx tsx src/index.ts all               — Run full pipeline (crawl + download + extract)
 *   npx tsx src/index.ts all --set=12       — Full pipeline for data set 12 only
 */

import { crawlAllDataSets } from './crawler.js';
import { runDownloader } from './downloader.js';
import { runExtractor } from './extractor.js';
import { log } from './utils.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const command = args[0];
  const setArg = args.find((a) => a.startsWith('--set='));
  const setId = setArg ? parseInt(setArg.split('=')[1], 10) : undefined;
  return { command, setId };
}

async function main() {
  const { command, setId } = parseArgs();

  log('INFO', `Starting Epstein Files Scraper`, { command, setId });

  if (!command) {
    console.log(`
Usage:
  npx tsx src/index.ts <command> [options]

Commands:
  crawl      Discover all file URLs and insert into scrape_jobs
  download   Download all pending files and upload to Supabase Storage
  extract    Extract text from downloaded PDFs
  all        Run full pipeline (crawl + download + extract)

Options:
  --set=N    Only process data set with this ID (e.g. --set=12)

Examples:
  npx tsx src/index.ts all --set=12     # Test with Data Set 12 first (smallest)
  npx tsx src/index.ts crawl            # Discover all URLs
  npx tsx src/index.ts download         # Download queued files
  npx tsx src/index.ts extract          # Extract text from PDFs
`);
    process.exit(0);
  }

  const setIds = setId ? [setId] : undefined;

  switch (command) {
    case 'crawl':
      await crawlAllDataSets(setIds);
      break;

    case 'download':
      await runDownloader({ dataSetId: setId });
      break;

    case 'extract':
      await runExtractor();
      break;

    case 'all':
      log('INFO', 'Running full pipeline...');
      await crawlAllDataSets(setIds);
      log('INFO', 'Crawl complete. Starting download...');
      await runDownloader({ dataSetId: setId });
      log('INFO', 'Download complete. Starting text extraction...');
      await runExtractor();
      log('INFO', 'Full pipeline complete!');
      break;

    default:
      log('ERROR', `Unknown command: ${command}`);
      process.exit(1);
  }
}

main().catch((err) => {
  log('ERROR', 'Fatal error', { error: (err as Error).message });
  process.exit(1);
});
