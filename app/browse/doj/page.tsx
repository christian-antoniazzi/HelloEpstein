import { createClient } from '@/lib/supabase-server';
import Header from '@/components/Header';
import DataSetCard from '@/components/DataSetCard';
import { DataSet } from '@/lib/types';

export const revalidate = 3600;

export default async function DojBrowsePage() {
  const supabase = await createClient();
  const { data: dataSets } = await supabase
    .from('data_sets')
    .select('*')
    .eq('source', 'doj')
    .order('set_number');

  return (
    <div className="min-h-screen">
      <Header title="DOJ DISCLOSURES" showBack={true} />
      <div className="px-4 py-6 space-y-3">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {dataSets?.length || 12} data sets from the Department of Justice Epstein Library
        </p>
        {(dataSets as DataSet[] || []).map((ds) => (
          <DataSetCard
            key={ds.id}
            dataSet={ds}
            href={`/browse/doj/${ds.id}`}
          />
        ))}
        {(!dataSets || dataSets.length === 0) && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm">No data sets found. Run the scraper to populate data.</p>
          </div>
        )}
      </div>
    </div>
  );
}
