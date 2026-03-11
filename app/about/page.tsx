import Header from '@/components/Header';
import Link from 'next/link';

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <Header title="ABOUT" showBack={true} showSearch={false} />
      <div className="px-4 py-6 space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
          <h2 className="font-bold text-gray-900 dark:text-white">About This Project</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            The Epstein Files Navigator provides a mobile-friendly interface to browse and search
            the publicly released government documents related to the Jeffrey Epstein case.
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            All documents are official public records released under the{' '}
            <strong className="text-gray-900 dark:text-white">
              Epstein Files Transparency Act (H.R. 4405)
            </strong>
            , signed November 19, 2025.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
          <h2 className="font-bold text-gray-900 dark:text-white">Sources</h2>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                DOJ Epstein Library
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                3M+ pages, 180K images, 2K videos across 12 data sets
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                justice.gov/epstein
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                House Oversight Committee
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                33,295+ pages from the House Committee on Oversight
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                oversight.house.gov
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
          <h2 className="font-bold text-gray-900 dark:text-white">Methodology</h2>
          <ul className="space-y-2">
            {[
              'Files scraped via automated crawler (Playwright + Cheerio)',
              'Text extracted from PDFs using pdf-parse',
              'Handwritten/scanned documents processed with Tesseract.js OCR',
              'Full-text search powered by Postgres (Supabase)',
              'Files stored in Supabase Storage buckets',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800 p-5">
          <h2 className="font-bold text-amber-900 dark:text-amber-300 mb-2">Important Notice</h2>
          <p className="text-sm text-amber-800 dark:text-amber-400 leading-relaxed">
            Some documents may contain disturbing content including descriptions of crimes against
            minors. All files are official government releases. OCR accuracy may vary for
            handwritten or low-quality scanned documents.
          </p>
        </div>

        <div className="text-center py-4 space-y-2">
          <p className="text-xs text-gray-400 dark:text-gray-600">
            DOJ last updated: February 13, 2026
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Home
            </Link>
            <Link href="/browse" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Browse
            </Link>
            <Link href="/search" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Search
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
