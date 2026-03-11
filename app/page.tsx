import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import Header from '@/components/Header';
import SearchBar from '@/components/SearchBar';
import StatCard from '@/components/StatCard';
import { formatNumber } from '@/lib/format';

export const revalidate = 3600;

async function getStats() {
  try {
    const supabase = await createClient();
    const [documentsResult, dataSetsResult, pageCountResult] = await Promise.all([
      supabase.from('documents').select('id', { count: 'exact', head: true }),
      supabase.from('data_sets').select('*').order('id'),
      supabase.from('documents').select('page_count').not('page_count', 'is', null),
    ]);
    const totalDocuments = documentsResult.count || 0;
    const dataSets = dataSetsResult.data || [];
    const totalPages = (pageCountResult.data || []).reduce(
      (sum, d) => sum + (d.page_count || 0),
      0
    );
    return { totalDocuments, totalPages, totalDataSets: dataSets.length };
  } catch {
    return { totalDocuments: 0, totalPages: 0, totalDataSets: 13 };
  }
}

const DATA_SET_SUMMARIES = [
  { label: 'DS 1–8', desc: 'Court Docs & FBI 302s', color: 'bg-blue-500' },
  { label: 'DS 9', desc: 'Email Evidence', color: 'bg-purple-500' },
  { label: 'DS 10', desc: 'Images & Videos', color: 'bg-red-500' },
  { label: 'DS 11', desc: 'Financial / Flights', color: 'bg-green-500' },
  { label: 'DS 12', desc: 'Supplemental Items', color: 'bg-yellow-500' },
];

export default async function HomePage() {
  const stats = await getStats();

  return (
    <div className="min-h-screen">
      <Header showBack={false} />
      <div className="px-4 py-6 space-y-6">
        <SearchBar placeholder="Search all documents..." />

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
            Quick Stats
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon="📄"
              value={stats.totalPages > 0 ? `${formatNumber(stats.totalPages)}+` : '3M+'}
              label="Pages"
            />
            <StatCard icon="🖼️" value="180K+" label="Images" />
            <StatCard icon="🎬" value="2K+" label="Videos" />
            <StatCard icon="📁" value={String(stats.totalDataSets || 13)} label="Data Sets" />
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
            Browse by Source
          </h2>
          <div className="space-y-2">
            <Link href="/browse/doj" className="block">
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3 hover:shadow-md transition-all active:scale-95">
                <span className="text-2xl">📁</span>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    DOJ Disclosures
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    12 data sets — court docs, FBI 302s, emails, financial records
                  </p>
                </div>
                <span className="text-gray-400 dark:text-gray-500">→</span>
              </div>
            </Link>
            <Link href="/browse/house" className="block">
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3 hover:shadow-md transition-all active:scale-95">
                <span className="text-2xl">🏛️</span>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    House Oversight Committee
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    33,295+ pages released by House Oversight
                  </p>
                </div>
                <span className="text-gray-400 dark:text-gray-500">→</span>
              </div>
            </Link>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
            Data Sets at a Glance
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {DATA_SET_SUMMARIES.map((ds) => (
              <div key={ds.label} className="flex items-center gap-3 px-4 py-3">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ds.color}`} />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-14">
                  {ds.label}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">{ds.desc}</span>
              </div>
            ))}
          </div>
        </section>

        <p className="text-xs text-center text-gray-400 dark:text-gray-600 pb-2">
          Public records released under the Epstein Files Transparency Act (H.R. 4405)
        </p>
      </div>
    </div>
  );
}
