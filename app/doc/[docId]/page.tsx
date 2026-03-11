'use client';

import { use, useState, useEffect } from 'react';
import Header from '@/components/Header';
import { Document, ExtractedText } from '@/lib/types';
import { formatFileSize, fileTypeIcon } from '@/lib/format';

type Tab = 'pdf' | 'text' | 'info';

interface PageProps {
  params: Promise<{ docId: string }>;
}

export default function DocViewerPage({ params }: PageProps) {
  const { docId } = use(params);
  const [doc, setDoc] = useState<Document | null>(null);
  const [extractedText, setExtractedText] = useState<ExtractedText[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('pdf');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDoc() {
      try {
        const [docRes, textRes] = await Promise.all([
          fetch(`/api/documents/${docId}`),
          fetch(`/api/documents/${docId}/text`),
        ]);
        const docData = await docRes.json();
        const textData = await textRes.json();
        setDoc(docData.document);
        setExtractedText(textData.pages || []);
      } catch {
        // handle error silently
      } finally {
        setLoading(false);
      }
    }
    loadDoc();
  }, [docId]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header showBack={true} showSearch={false} />
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen">
        <Header showBack={true} showSearch={false} />
        <div className="px-4 py-12 text-center text-gray-400">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-sm">Document not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header title="DOC VIEWER" showBack={true} showSearch={false} />
      <div className="px-4 py-4 space-y-4">
        {/* Doc metadata */}
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{fileTypeIcon(doc.file_type)}</span>
            <h1 className="font-semibold text-gray-900 dark:text-white text-sm truncate">
              {doc.filename}
            </h1>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {doc.data_sets?.name} •{' '}
            {doc.page_count ? `${doc.page_count} pages • ` : ''}
            {formatFileSize(doc.file_size_bytes)}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {doc.storage_url && (
            <a
              href={doc.storage_url}
              download={doc.filename}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
            >
              ⬇️ Download
            </a>
          )}
          {doc.original_url && (
            <a
              href={doc.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              📤 Original
            </a>
          )}
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {(['pdf', 'text', 'info'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 text-sm font-medium capitalize transition-colors
                ${activeTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
            >
              {tab === 'pdf' ? '📄 PDF' : tab === 'text' ? '📝 Text' : 'ℹ️ Info'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'pdf' && (
          <div>
            {doc.storage_url ? (
              <iframe
                src={doc.storage_url}
                className="pdf-viewer rounded-xl border border-gray-200 dark:border-gray-700"
                title={doc.filename}
              />
            ) : (
              <div className="text-center py-12 text-gray-400 dark:text-gray-600">
                <p className="text-4xl mb-3">📄</p>
                <p className="text-sm">PDF not yet available</p>
                <p className="text-xs mt-2">Run the downloader to fetch this file.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'text' && (
          <div className="space-y-4">
            {extractedText.length > 0 ? (
              extractedText.map((page) => (
                <div key={page.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                  <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 mb-2">
                    Page {page.page_number}
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {page.content}
                  </p>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-gray-400 dark:text-gray-600">
                <p className="text-4xl mb-3">📝</p>
                <p className="text-sm">
                  {doc.file_type === 'pdf'
                    ? 'Text not yet extracted. Run the extractor to process this PDF.'
                    : 'Text extraction is only available for PDF documents.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {[
              { label: 'Filename', value: doc.filename },
              { label: 'File Type', value: doc.file_type.toUpperCase() },
              { label: 'File Size', value: formatFileSize(doc.file_size_bytes) },
              { label: 'Pages', value: doc.page_count ? String(doc.page_count) : 'Unknown' },
              { label: 'Data Set', value: doc.data_sets?.name || String(doc.data_set_id) },
              { label: 'Status', value: doc.download_status },
              { label: 'Text Extracted', value: doc.text_extracted ? 'Yes' : 'No' },
              { label: 'Extraction Method', value: doc.extraction_method || 'N/A' },
              { label: 'Added', value: new Date(doc.created_at).toLocaleDateString() },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between px-4 py-3">
                <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
                <span className="text-xs font-medium text-gray-900 dark:text-white text-right max-w-[60%] truncate">
                  {value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
