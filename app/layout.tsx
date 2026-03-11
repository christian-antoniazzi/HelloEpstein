import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import BottomNav from '@/components/BottomNav';
import ContentWarning from '@/components/ContentWarning';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Epstein Files Navigator',
  description:
    'Mobile-friendly viewer for publicly released DOJ Epstein Files under the Epstein Files Transparency Act (H.R. 4405)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.className} bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white min-h-screen`}
      >
        <ContentWarning />
        <main className="max-w-screen-lg mx-auto pb-20">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
