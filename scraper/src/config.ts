import 'dotenv/config';

export const CONFIG = {
  supabaseUrl: process.env.SUPABASE_URL!,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY!,
  baseUrl: 'https://www.justice.gov/epstein/doj-disclosures',
  maxConcurrentDownloads: 5,
  delayBetweenRequests: 1000,
  retryAttempts: 3,
  retryDelay: 5000,
  userAgent: 'EpsteinFilesResearchBot/1.0 (Public Records Research)',
  timeout: 120000,
  ocrFallbackThreshold: 50,
  storageBuckets: {
    pdf: 'epstein-pdfs',
    image: 'epstein-images',
    video: 'epstein-videos',
    audio: 'epstein-audio',
    other: 'epstein-other',
  },
} as const;

// Validate required env vars
if (!CONFIG.supabaseUrl || !CONFIG.supabaseServiceKey) {
  console.error('ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
  process.exit(1);
}
