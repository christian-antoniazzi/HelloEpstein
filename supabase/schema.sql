-- ============================================================
-- Epstein Files Navigator — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Data set metadata (12 DOJ sets + 1 House Oversight)
CREATE TABLE data_sets (
  id SERIAL PRIMARY KEY,
  source TEXT NOT NULL CHECK (source IN ('doj', 'house_oversight')),
  set_number INTEGER,
  name TEXT NOT NULL,
  description TEXT,
  source_url TEXT NOT NULL,
  total_files INTEGER DEFAULT 0,
  total_size_bytes BIGINT DEFAULT 0,
  scrape_status TEXT DEFAULT 'pending' CHECK (scrape_status IN ('pending', 'crawling', 'downloading', 'complete', 'error')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual documents (every file scraped)
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_set_id INTEGER REFERENCES data_sets(id),
  filename TEXT NOT NULL,
  original_url TEXT NOT NULL UNIQUE,
  file_type TEXT NOT NULL,
  file_size_bytes BIGINT,
  page_count INTEGER,
  storage_path TEXT,
  storage_url TEXT,
  text_extracted BOOLEAN DEFAULT FALSE,
  extraction_method TEXT,
  text_preview TEXT,
  download_status TEXT DEFAULT 'pending' CHECK (download_status IN ('pending', 'downloading', 'complete', 'failed', 'skipped')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Extracted text (separate table for full-text search performance)
CREATE TABLE extracted_text (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  page_number INTEGER,
  content TEXT NOT NULL,
  search_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Full-text search index
CREATE INDEX idx_extracted_text_search ON extracted_text USING GIN (search_vector);

-- Scrape job queue
CREATE TABLE scrape_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_set_id INTEGER REFERENCES data_sets(id),
  url TEXT NOT NULL UNIQUE,
  file_type TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'downloading', 'complete', 'failed')),
  attempts INTEGER DEFAULT 0,
  last_error TEXT,
  document_id UUID REFERENCES documents(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Named entities (optional enhancement)
CREATE TABLE entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('person', 'organization', 'location', 'date')),
  entity_value TEXT NOT NULL,
  mention_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_entities_value ON entities(entity_value);
CREATE INDEX idx_documents_data_set ON documents(data_set_id);
CREATE INDEX idx_documents_file_type ON documents(file_type);
CREATE INDEX idx_documents_status ON documents(download_status);

-- ============================================================
-- Full-Text Search Function
-- ============================================================
CREATE OR REPLACE FUNCTION search_documents(
  query_text TEXT,
  result_limit INTEGER DEFAULT 20,
  result_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  document_id UUID,
  filename TEXT,
  file_type TEXT,
  data_set_id INTEGER,
  data_set_name TEXT,
  text_preview TEXT,
  page_number INTEGER,
  rank REAL,
  storage_url TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id AS document_id,
    d.filename,
    d.file_type,
    d.data_set_id,
    ds.name AS data_set_name,
    ts_headline('english', et.content, plainto_tsquery('english', query_text),
      'StartSel=<mark>, StopSel=</mark>, MaxWords=50, MinWords=20') AS text_preview,
    et.page_number,
    ts_rank(et.search_vector, plainto_tsquery('english', query_text)) AS rank,
    d.storage_url
  FROM extracted_text et
  JOIN documents d ON d.id = et.document_id
  JOIN data_sets ds ON ds.id = d.data_set_id
  WHERE et.search_vector @@ plainto_tsquery('english', query_text)
  ORDER BY rank DESC
  LIMIT result_limit
  OFFSET result_offset;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- Seed Data: 12 DOJ Data Sets + House Oversight
-- ============================================================
INSERT INTO data_sets (source, set_number, name, description, source_url) VALUES
  ('doj', 1, 'Data Set 1', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-1-files'),
  ('doj', 2, 'Data Set 2', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-2-files'),
  ('doj', 3, 'Data Set 3', 'FBI 302 interview memos', 'https://www.justice.gov/epstein/doj-disclosures/data-set-3-files'),
  ('doj', 4, 'Data Set 4', 'Depositions and correspondence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-4-files'),
  ('doj', 5, 'Data Set 5', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-5-files'),
  ('doj', 6, 'Data Set 6', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-6-files'),
  ('doj', 7, 'Data Set 7', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-7-files'),
  ('doj', 8, 'Data Set 8', 'Court documents and evidence', 'https://www.justice.gov/epstein/doj-disclosures/data-set-8-files'),
  ('doj', 9, 'Data Set 9', 'Email evidence — Epstein correspondence with high-profile individuals, internal DOJ memos re: 2008 NPA', 'https://www.justice.gov/epstein/doj-disclosures/data-set-9-files'),
  ('doj', 10, 'Data Set 10', '180,000 images and 2,000 videos seized from Epstein properties (heavily redacted)', 'https://www.justice.gov/epstein/doj-disclosures/data-set-10-files'),
  ('doj', 11, 'Data Set 11', 'Financial ledgers, flight manifests, property seizure records', 'https://www.justice.gov/epstein/doj-disclosures/data-set-11-files'),
  ('doj', 12, 'Data Set 12', 'Late productions and supplemental items (~150 documents)', 'https://www.justice.gov/epstein/doj-disclosures/data-set-12-files'),
  ('house_oversight', NULL, 'House Oversight Committee', '33,295+ pages released by House Committee on Oversight and Government Reform', 'https://oversight.house.gov/release/oversight-committee-releases-epstein-records-provided-by-the-department-of-justice/');

-- ============================================================
-- Storage Bucket RLS Policies (run after creating buckets)
-- ============================================================
-- Allow public read access to all epstein buckets
-- Run these after creating buckets in the Supabase dashboard:
--
-- INSERT INTO storage.buckets (id, name, public) VALUES ('epstein-pdfs', 'epstein-pdfs', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('epstein-images', 'epstein-images', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('epstein-videos', 'epstein-videos', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('epstein-audio', 'epstein-audio', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('epstein-other', 'epstein-other', true);
