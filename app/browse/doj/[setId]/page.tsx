import { createClient } from '@/lib/supabase-server';
import Header from '@/components/Header';
import FileCard from '@/components/FileCard';
import { Document, DataSet } from '@/lib/types';
import { formatNumber } from '@/lib/format';

export const revalidate = 3600;

const PAGE_SIZE = 20;

interface PageProps {
  params: Promise<{ setId: string }>;
  searchParams: Promise<{ page?: string; type?: string }>;
}

export default async function DataSetPage({ params, searchParams }: PageProps) {
  const { setId } = await params;
  const { page: pageParam, type: typeParam } = await searchParams;

  const page = parseInt(pageParam || '1', 10);
  const offset = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();

  const [dataSetResult, documentsResult] = await Promise.all([
    supabase.from('data_sets').select('*').eq('id', setId).single(),
    supabase
      .from('documents')
      .select('*', { count: 'exact' })
      .eq('data_set_id', setId)
      .eq('download_status', 'complete')
      .order('filename')
      .range(offset, offset + PAGE_SIZE - 1),
  ]);

  const dataSet = dataSetResult.data as DataSet | null;
  const documents = documentsResult.data as Document[] || [];
  const totalCount = documentsResult.count || 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="min-h-screen">
      <Header
        title={dataSet?.name?.toUpperCase() || 'DATA SET'}
        showBack={true}
      />
      <div className="px-4 py-4 space-y-4">
        {dataSet && (
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
            <p className="text-xs text-blue-700 dark:text-blue-300">{dataSet.description}</p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {formatNumber(totalCount)} files
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Page {page} of {totalPages || 1}
          </p>
        </div>

        <div className="space-y-3">
          {documents.map((doc) => (
            <FileCard key={doc.id} document={doc} />
          ))}
        </div>

        {documents.length === 0 && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm">
              No files downloaded yet. Run the scraper to populate this data set.
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex gap-2 justify-center py-4">
            {page > 1 && (
              <a
                href={`/browse/doj/${setId}?page=${page - 1}`}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`/browse/doj/${setId}?page=${page + 1}`}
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
