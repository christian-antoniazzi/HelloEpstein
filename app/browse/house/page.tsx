import { createClient } from '@/lib/supabase-server';
import Header from '@/components/Header';
import FileCard from '@/components/FileCard';
import { Document } from '@/lib/types';
import { formatNumber } from '@/lib/format';

export const revalidate = 3600;

const PAGE_SIZE = 20;

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function HouseBrowsePage({ searchParams }: PageProps) {
  const { page: pageParam } = await searchParams;
  const page = parseInt(pageParam || '1', 10);
  const offset = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();

  const { data: dataSet } = await supabase
    .from('data_sets')
    .select('*')
    .eq('source', 'house_oversight')
    .single();

  const { data: documents, count: totalCount } = await supabase
    .from('documents')
    .select('*', { count: 'exact' })
    .eq('data_set_id', dataSet?.id || 0)
    .eq('download_status', 'complete')
    .order('filename')
    .range(offset, offset + PAGE_SIZE - 1);

  const total = totalCount || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="min-h-screen">
      <Header title="HOUSE OVERSIGHT" showBack={true} />
      <div className="px-4 py-4 space-y-4">
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4">
          <p className="text-xs text-amber-700 dark:text-amber-300">
            33,295+ pages released by the House Committee on Oversight and Government Reform
          </p>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {formatNumber(total)} files
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Page {page} of {totalPages || 1}
          </p>
        </div>

        <div className="space-y-3">
          {(documents as Document[] || []).map((doc) => (
            <FileCard key={doc.id} document={doc} />
          ))}
        </div>

        {(!documents || documents.length === 0) && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm">No files downloaded yet.</p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex gap-2 justify-center py-4">
            {page > 1 && (
              <a
                href={`/browse/house?page=${page - 1}`}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`/browse/house?page=${page + 1}`}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                Next →
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
