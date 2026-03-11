'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  showSearch?: boolean;
}

export default function Header({ title = 'EPSTEIN FILES NAVIGATOR', showBack = false, showSearch = true }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="max-w-screen-lg mx-auto px-4 h-14 flex items-center gap-3">
        {showBack ? (
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 -ml-2"
            aria-label="Go back"
          >
            ←
          </button>
        ) : (
          <Link
            href="/"
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 -ml-2"
            aria-label="Menu"
          >
            ☰
          </Link>
        )}

        <h1 className="flex-1 text-sm font-bold tracking-wide truncate text-gray-900 dark:text-white">
          {title}
        </h1>

        {showSearch && (
          <Link
            href="/search"
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 -mr-2"
            aria-label="Search"
          >
            🔍
          </Link>
        )}
      </div>
    </header>
  );
}
