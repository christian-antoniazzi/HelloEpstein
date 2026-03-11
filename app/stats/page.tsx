import { createClient } from '@/lib/supabase-server';
import Header from '@/components/Header';
import { formatNumber, formatFileSize } from '@/lib/format';

export const revalidate = 300;

async function getStats() {
  try {
    const supabase = await createClient();

    const [totalDocsResult, byTypeResult, dataSetsResult, scrapeJobsResult] = await Promise.all([
      supabase.from('documents').select('id', { count: 'exact', head: true }),
      supabase.from('documents').select('file_type'),
      supabase.from('data_sets').select('*').order('id'),
      supabase
        .from('scrape_jobs')
        .select('status')
    ]);

    const totalDocs = totalDocsResult.count || 0;

    // Aggregate by file type
    const typeCounts: Record<string, number> = {};
    (byTypeResult.data || []).forEach((d) => {
      typeCounts[d.file_type] = (typeCounts[d.file_type] || 0) + 1;
    });
    const byFileType = Object.entries(typeCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    // Aggregate scrape jobs by status
    const jobStatusCounts: Record<string, number> = {};
    (scrapeJobsResult.data || []).forEach((j) => {
      jobStatusCounts[j.status] = (jobStatusCounts[j.status] || 0) + 1;
    });

    return {
      totalDocs,
      byFileType,
      dataSets: dataSetsResult.data || [],
      jobStatusCounts,
    };
  } catch {
    return { totalDocs: 0, byFileType: [], dataSets: [], jobStatusCounts: {} };
  }
}

const STATUS_COLORS: Record<string, string> = {
  complete: 'bg-green-500',
  downloading: 'bg-yellow-500',
  crawling: 'bg-blue-500',
  pending: 'bg-gray-300 dark:bg-gray-600',
  error: 'bg-red-500',
  failed: 'bg-red-400',
};

const TYPE_COLORS: Record<string, string> = {
  pdf: 'bg-red-500',
  image: 'bg-blue-500',
  video: 'bg-purple-500',
  audio: 'bg-green-500',
  other: 'bg-gray-400',
};

export default async function StatsPage() {
  const stats = await getStats();
  const totalJobStatuses = Object.values(stats.jobStatusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen">
      <Header title="STATS" showBack={true} />
      <div className="px-4 py-6 space-y-6">
        {/* Total */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 text-center">
          <p className="text-4xl font-bold text-gray-900 dark:text-white">
            {formatNumber(stats.totalDocs)}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total Files Downloaded</p>
        </div>

        {/* By file type */}
        {stats.byFileType.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
              By File Type
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {stats.byFileType.map(({ type, count }) => {
                const pct = stats.totalDocs > 0 ? Math.round((count / stats.totalDocs) * 100) : 0;
                return (
                  <div key={type} className="px-4 py-3">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 uppercase">
                        {type}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {formatNumber(count)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${TYPE_COLORS[type] || 'bg-gray-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* By data set */}
        {stats.dataSets.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
              Data Sets
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {stats.dataSets.map((ds) => (
                <div key={ds.id} className="px-4 py-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate flex-1">
                      {ds.name}
                    </span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {ds.total_files > 0 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatNumber(ds.total_files)} files
                        </span>
                      )}
                      {ds.total_size_bytes > 0 && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {formatFileSize(ds.total_size_bytes)}
                        </span>
                      )}
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-full font-medium capitalize ${
                          ds.scrape_status === 'complete'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                            : ds.scrape_status === 'error'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                        }`}
                      >
                        {ds.scrape_status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Scrape queue progress */}
        {totalJobStatuses > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
              Scrape Queue
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {Object.entries(stats.jobStatusCounts).map(([status, count]) => {
                const pct = Math.round((count / totalJobStatuses) * 100);
                return (
                  <div key={status} className="px-4 py-3">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                        {status}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {formatNumber(count)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${STATUS_COLORS[status] || 'bg-gray-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {stats.totalDocs === 0 && stats.dataSets.length === 0 && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">📊</p>
            <p className="text-sm">No data yet. Run the scraper to populate stats.</p>
          </div>
        )}
      </div>
    </div>
  );
}
