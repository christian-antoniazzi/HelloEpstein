import Link from 'next/link';
import { DataSet } from '@/lib/types';
import { formatFileSize, formatNumber } from '@/lib/format';

interface DataSetCardProps {
  dataSet: DataSet;
  href: string;
}

const STATUS_COLORS: Record<string, string> = {
  complete: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  downloading: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  crawling: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  pending: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

export default function DataSetCard({ dataSet, href }: DataSetCardProps) {
  const statusColor = STATUS_COLORS[dataSet.scrape_status] || STATUS_COLORS.pending;

  return (
    <Link href={href} className="block">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md dark:hover:border-gray-600 transition-all active:scale-95">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-lg">📁</span>
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                {dataSet.name}
              </h3>
            </div>
            {dataSet.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 line-clamp-2">
                {dataSet.description}
              </p>
            )}
            <div className="flex items-center gap-3 mt-2">
              {dataSet.total_files > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatNumber(dataSet.total_files)} files
                </span>
              )}
              {dataSet.total_size_bytes > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatFileSize(dataSet.total_size_bytes)}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusColor}`}>
              {dataSet.scrape_status}
            </span>
            <span className="text-gray-400 dark:text-gray-500 text-lg">→</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
