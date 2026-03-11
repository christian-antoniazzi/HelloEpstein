'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { SearchResult } from '@/lib/types';
import { fileTypeIcon, fileTypeBadgeColor } from '@/lib/format';
import { Suspense } from 'react';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setTotalCount(0);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=20`);
      const data = await res.json();
      setResults(data.results || []);
      setTotalCount(data.total || 0);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQ) performSearch(initialQ);
  }, [initialQ, performSearch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setQuery(q);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      performSearch(query.trim());
    }
  };

  return (
    <div className="min-h-screen">
      <Header title="SEARCH" showBack={true} showSearch={false} />
      <div className="px-4 py-4 space-y-4">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none">
              🔍
            </span>
            <input
              type="search"
              value={query}
              onChange={handleChange}
              placeholder="Search all documents..."
              autoFocus
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
        </form>

        {loading && (
          <div className="flex items-center justify-center py-8 gap-3">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-500 dark:text-gray-400">Searching...</p>
          </div>
        )}

        {!loading && query && results.length === 0 && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-sm">No results for &ldquo;{query}&rdquo;</p>
            <p className="text-xs mt-2">
              Text search requires documents to be downloaded and text extracted.
            </p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {totalCount} results for &ldquo;<strong>{query}</strong>&rdquo;
            </p>
            <div className="space-y-3">
              {results.map((result) => (
                <Link key={`${result.document_id}-${result.page_number}`} href={`/doc/${result.document_id}`} className="block">
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-all active:scale-95">
                    <div className="flex items-start gap-3">
                      <span className="text-xl flex-shrink-0">{fileTypeIcon(result.file_type)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                          {result.filename}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {result.data_set_name}
                          </span>
                          {result.page_number && (
                            <span className="text-xs text-gray-400">• p.{result.page_number}</span>
                          )}
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium uppercase ${fileTypeBadgeColor(result.file_type)}`}>
                            {result.file_type}
                          </span>
                        </div>
                        {result.text_preview && (
                          <p
                            className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed"
                            dangerouslySetInnerHTML={{ __html: result.text_preview }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        {!query && !loading && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-sm">Search across all extracted document text</p>
            <p className="text-xs mt-2">Try: &ldquo;flight manifest&rdquo;, &ldquo;Palm Beach&rdquo;, &ldquo;NPA&rdquo;</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
