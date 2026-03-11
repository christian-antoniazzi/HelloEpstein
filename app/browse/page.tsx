import Link from 'next/link';
import Header from '@/components/Header';

export default function BrowsePage() {
  return (
    <div className="min-h-screen">
      <Header title="BROWSE" showBack={true} />
      <div className="px-4 py-6 space-y-4">
        <Link href="/browse/doj" className="block">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-all active:scale-95">
            <div className="flex items-center gap-4">
              <span className="text-4xl">📁</span>
              <div className="flex-1">
                <h2 className="font-bold text-gray-900 dark:text-white">DOJ Disclosures</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  12 data sets including court documents, FBI 302 interview memos, depositions,
                  emails, financial ledgers, flight manifests, and 180K+ images
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 font-medium">
                  justice.gov/epstein →
                </p>
              </div>
            </div>
          </div>
        </Link>

        <Link href="/browse/house" className="block">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-all active:scale-95">
            <div className="flex items-center gap-4">
              <span className="text-4xl">🏛️</span>
              <div className="flex-1">
                <h2 className="font-bold text-gray-900 dark:text-white">
                  House Oversight Committee
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  33,295+ pages released by the House Committee on Oversight and Government
                  Reform — records provided by the Department of Justice
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 font-medium">
                  oversight.house.gov →
                </p>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
