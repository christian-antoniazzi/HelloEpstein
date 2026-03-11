export interface DataSet {
  id: number;
  source: 'doj' | 'house_oversight';
  set_number: number | null;
  name: string;
  description: string | null;
  source_url: string;
  total_files: number;
  total_size_bytes: number;
  scrape_status: 'pending' | 'crawling' | 'downloading' | 'complete' | 'error';
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  data_set_id: number;
  filename: string;
  original_url: string;
  file_type: string;
  file_size_bytes: number | null;
  page_count: number | null;
  storage_path: string | null;
  storage_url: string | null;
  text_extracted: boolean;
  extraction_method: string | null;
  text_preview: string | null;
  download_status: 'pending' | 'downloading' | 'complete' | 'failed' | 'skipped';
  error_message: string | null;
  created_at: string;
  updated_at: string;
  data_sets?: { name: string } | null;
}

export interface ExtractedText {
  id: string;
  document_id: string;
  page_number: number;
  content: string;
  created_at: string;
}

export interface SearchResult {
  document_id: string;
  filename: string;
  file_type: string;
  data_set_id: number;
  data_set_name: string;
  text_preview: string;
  page_number: number;
  rank: number;
  storage_url: string | null;
}

export interface Stats {
  totalDocuments: number;
  totalPages: number;
  byFileType: { type: string; count: number }[];
  byDataSet: { name: string; count: number; size: number }[];
  scrapeProgress: { name: string; status: string; total: number }[];
}
