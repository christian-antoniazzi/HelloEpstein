import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim();
  const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
  const offset = parseInt(searchParams.get('offset') || '0', 10);

  if (!q || q.length < 2) {
    return NextResponse.json({ results: [], total: 0 });
  }

  try {
    const { data, error } = await supabase.rpc('search_documents', {
      query_text: q,
      result_limit: limit,
      result_offset: offset,
    });

    if (error) {
      console.error('Search error:', error);
      return NextResponse.json({ error: 'Search failed', results: [], total: 0 }, { status: 500 });
    }

    return NextResponse.json({
      results: data || [],
      total: (data || []).length,
      query: q,
    });
  } catch (err) {
    console.error('Search exception:', err);
    return NextResponse.json({ error: 'Search failed', results: [], total: 0 }, { status: 500 });
  }
}
