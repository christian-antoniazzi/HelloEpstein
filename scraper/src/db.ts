import { createClient } from '@supabase/supabase-js';
import { CONFIG } from './config.js';

export const supabase = createClient(CONFIG.supabaseUrl, CONFIG.supabaseServiceKey);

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
}

export interface ScrapeJob {
  id: string;
  data_set_id: number;
  url: string;
  file_type: string | null;
  status: 'pending' | 'downloading' | 'complete' | 'failed';
  attempts: number;
  last_error: string | null;
  document_id: string | null;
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
}

export async function getAllDataSets(): Promise<DataSet[]> {
  const { data, error } = await supabase.from('data_sets').select('*').order('id');
  if (error) throw new Error(`Failed to fetch data sets: ${error.message}`);
  return data as DataSet[];
}

export async function updateDataSetStatus(
  id: number,
  status: DataSet['scrape_status']
): Promise<void> {
  const { error } = await supabase
    .from('data_sets')
    .update({ scrape_status: status, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(`Failed to update data set status: ${error.message}`);
}

export async function upsertScrapeJob(job: {
  data_set_id: number;
  url: string;
  file_type: string;
}): Promise<void> {
  const { error } = await supabase.from('scrape_jobs').upsert(
    {
      data_set_id: job.data_set_id,
      url: job.url,
      file_type: job.file_type,
      status: 'pending',
    },
    { onConflict: 'url', ignoreDuplicates: true }
  );
  if (error) throw new Error(`Failed to upsert scrape job: ${error.message}`);
}

export async function getPendingJobs(limit = 50): Promise<ScrapeJob[]> {
  const { data, error } = await supabase
    .from('scrape_jobs')
    .select('*')
    .eq('status', 'pending')
    .order('data_set_id', { ascending: true })
    .limit(limit);
  if (error) throw new Error(`Failed to fetch pending jobs: ${error.message}`);
  return data as ScrapeJob[];
}

export async function updateScrapeJob(
  id: string,
  updates: Partial<ScrapeJob>
): Promise<void> {
  const { error } = await supabase
    .from('scrape_jobs')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(`Failed to update scrape job: ${error.message}`);
}

export async function createDocument(doc: Omit<Document, 'id'>): Promise<string> {
  const { data, error } = await supabase
    .from('documents')
    .insert(doc)
    .select('id')
    .single();
  if (error) throw new Error(`Failed to create document: ${error.message}`);
  return (data as { id: string }).id;
}

export async function updateDocument(id: string, updates: Partial<Document>): Promise<void> {
  const { error } = await supabase
    .from('documents')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(`Failed to update document: ${error.message}`);
}

export async function getPdfsForExtraction(limit = 20): Promise<Document[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('text_extracted', false)
    .eq('file_type', 'pdf')
    .eq('download_status', 'complete')
    .limit(limit);
  if (error) throw new Error(`Failed to fetch PDFs for extraction: ${error.message}`);
  return data as Document[];
}

export async function insertExtractedText(
  documentId: string,
  pageNumber: number,
  content: string
): Promise<void> {
  const { error } = await supabase.from('extracted_text').insert({
    document_id: documentId,
    page_number: pageNumber,
    content,
  });
  if (error) throw new Error(`Failed to insert extracted text: ${error.message}`);
}

export async function updateDataSetFileCounts(dataSetId: number): Promise<void> {
  const { data, error } = await supabase
    .from('documents')
    .select('file_size_bytes')
    .eq('data_set_id', dataSetId);
  if (error) throw new Error(`Failed to aggregate data set counts: ${error.message}`);

  const totalFiles = data.length;
  const totalBytes = data.reduce((sum, d) => sum + (d.file_size_bytes || 0), 0);

  await supabase
    .from('data_sets')
    .update({ total_files: totalFiles, total_size_bytes: totalBytes, updated_at: new Date().toISOString() })
    .eq('id', dataSetId);
}
