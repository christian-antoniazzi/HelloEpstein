import Link from 'next/link';
import { Document } from '@/lib/types';
import { formatFileSize, fileTypeIcon, fileTypeBadgeColor } from '@/lib/format';

interface FileCardProps {
  document: Document;
}

export default function FileCard({ document: doc }: FileCardProps) {
  return (
    <Link href={`/doc/${doc.id}`} className="block">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md dark:hover:border-gray-600 transition-all active:scale-95">
        <div className="flex items-start gap-3">
          <span className="text-2xl flex-shrink-0 mt-0.5">{fileTypeIcon(doc.file_type)}</span>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
              {doc.filename}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {doc.page_count && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {doc.page_count} pages
                </span>
              )}
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatFileSize(doc.file_size_bytes)}
              </span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium uppercase ${fileTypeBadgeColor(doc.file_type)}`}>
                {doc.file_type}
              </span>
            </div>
            {doc.text_preview && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                "{doc.text_preview.slice(0, 120)}..."
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
