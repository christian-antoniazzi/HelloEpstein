import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET() {
  try {
    const [docsResult, dataSetsResult, jobsResult] = await Promise.all([
      supabase.from('documents').select('file_type, file_size_bytes, page_count'),
      supabase.from('data_sets').select('*'),
      supabase.from('scrape_jobs').select('status'),
    ]);

    const docs = docsResult.data || [];
    const dataSets = dataSetsResult.data || [];
    const jobs = jobsResult.data || [];

    const totalDocuments = docs.length;
    const totalPages = docs.reduce((sum, d) => sum + (d.page_count || 0), 0);
    const totalBytes = docs.reduce((sum, d) => sum + (d.file_size_bytes || 0), 0);

    const typeCounts: Record<string, number> = {};
    docs.forEach((d) => {
      typeCounts[d.file_type] = (typeCounts[d.file_type] || 0) + 1;
    });

    const jobStatusCounts: Record<string, number> = {};
    jobs.forEach((j) => {
      jobStatusCounts[j.status] = (jobStatusCounts[j.status] || 0) + 1;
    });

    return NextResponse.json({
      totalDocuments,
      totalPages,
      totalBytes,
      byFileType: Object.entries(typeCounts).map(([type, count]) => ({ type, count })),
      dataSets,
      jobStatusCounts,
    });
  } catch (err) {
    return NextResponse.json({ error: 'Stats query failed' }, { status: 500 });
  }
}
