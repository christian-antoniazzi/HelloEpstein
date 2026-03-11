'use client';

import { useState, useEffect } from 'react';

const COOKIE_KEY = 'epstein_warning_dismissed';

export default function ContentWarning() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = document.cookie.includes(`${COOKIE_KEY}=true`);
    if (!dismissed) setVisible(true);
  }, []);

  function dismiss() {
    document.cookie = `${COOKIE_KEY}=true; max-age=${60 * 60 * 24 * 365}; path=/`;
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="text-3xl">⚠️</span>
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Content Notice</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              This site provides access to publicly released government documents related to the
              Jeffrey Epstein case. These materials were released under the Epstein Files Transparency
              Act (H.R. 4405) and are official public records.
            </p>
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 text-sm text-amber-800 dark:text-amber-300 space-y-2">
          <p className="font-semibold">This content may include:</p>
          <ul className="list-disc list-inside space-y-1 text-amber-700 dark:text-amber-400">
            <li>Graphic descriptions of crimes against minors</li>
            <li>Explicit material and disturbing imagery</li>
            <li>Sensitive personal information</li>
          </ul>
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-500">
          By continuing, you confirm you are 18+ and acknowledge the sensitive nature of this content.
          All documents are official government releases.
        </p>

        <button
          onClick={dismiss}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
        >
          I Understand — Continue
        </button>
      </div>
    </div>
  );
}
