import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { data, error } = await supabase
    .from('extracted_text')
    .select('*')
    .eq('document_id', id)
    .order('page_number');

  if (error) {
    return NextResponse.json({ pages: [] });
  }

  return NextResponse.json({ pages: data || [] });
}
