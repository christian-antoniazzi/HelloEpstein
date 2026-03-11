# Epstein Files Navigator — Claude Code Guide

## Project Overview

This is a **Next.js 14 + Supabase** project for browsing and searching the publicly released
Jeffrey Epstein files (DOJ Epstein Library + House Oversight Committee).

Public records under the **Epstein Files Transparency Act (H.R. 4405)**, signed Nov 19, 2025.

## Stack

- **Viewer:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Database + Storage:** Supabase (Postgres + Storage + Full-Text Search)
- **Scraper:** Node.js in `/scraper` (Playwright + Cheerio + pdf-parse + Tesseract.js)
- **Hosting:** Vercel (viewer), local machine (scraper)

## Quick Start

### 1. Supabase Setup

```bash
# Run supabase/schema.sql in the Supabase SQL Editor
# Create storage buckets in the dashboard:
#   epstein-pdfs, epstein-images, epstein-videos, epstein-audio, epstein-other
#   (all public read)
```

### 2. Environment Variables

```bash
cp .env.local.example .env.local
# Fill in your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

cp scraper/.env.example scraper/.env
# Fill in your SUPABASE_URL and SUPABASE_SERVICE_KEY (service role)
```

### 3. Install + Run Viewer

```bash
npm install
npm run dev
# Open http://localhost:3000
```

### 4. Install + Run Scraper

```bash
cd scraper
npm install
npx playwright install chromium

# Test with smallest data set first (~150 docs)
npx tsx src/index.ts all --set=12

# Full pipeline (after confirming DS 12 works)
npx tsx src/index.ts all
```

## Scraper Commands

```bash
cd scraper
npx tsx src/index.ts crawl --set=12    # Discover URLs for DS 12
npx tsx src/index.ts download          # Download queued files
npx tsx src/index.ts extract           # Extract text from PDFs
npx tsx src/index.ts all --set=12      # Full pipeline for DS 12
npx tsx src/index.ts all               # Full pipeline (all data sets, takes hours)
```

## Viewer Pages

| Route | Description |
|-------|-------------|
| `/` | Home dashboard with stats and quick nav |
| `/browse` | Source selector (DOJ vs House) |
| `/browse/doj` | DOJ data set grid |
| `/browse/doj/[setId]` | File listing for a data set |
| `/browse/house` | House Oversight file listing |
| `/search` | Full-text search (Supabase RPC) |
| `/doc/[docId]` | Document viewer (PDF + text + metadata) |
| `/stats` | Aggregate stats dashboard |
| `/about` | About + methodology |

## API Routes

| Route | Description |
|-------|-------------|
| `GET /api/search?q=...` | Full-text search via `search_documents` RPC |
| `GET /api/documents/[id]` | Single document metadata |
| `GET /api/documents/[id]/text` | Extracted text pages for a document |
| `GET /api/stats` | Aggregate statistics |

## Data Architecture

```
data_sets      — 12 DOJ sets + 1 House Oversight
documents      — Every downloaded file (metadata + storage URL)
extracted_text — PDF text pages (full-text search via tsvector)
scrape_jobs    — Download queue (url → status)
entities       — Named entities (optional, for people/org search)
```

## Storage Buckets

```
epstein-pdfs    — PDF files
epstein-images  — Images
epstein-videos  — Videos
epstein-audio   — Audio files
epstein-other   — Misc files
```

## Development Notes

- **Start with Data Set 12** (smallest, ~150 docs) to test the full pipeline end-to-end
- Supabase free tier = 1GB storage. DS 12 POC fits on free tier.
- Scraper is **resumable**: checks `scrape_jobs.status` before re-downloading
- PDF viewer uses `<iframe src={supabase_storage_url}>` for mobile compatibility
- Full-text search requires documents to be downloaded + text extracted first
- The DOJ age gate is a JavaScript modal — Playwright clicks "Yes" automatically

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set env vars in Vercel dashboard:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY
```
