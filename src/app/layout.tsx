import './globals.css';

import type { Metadata } from 'next';
import Link from 'next/link';

import { buttonClass } from '@/modules/_common/components/Button';
import { HistoryMenu } from '@/modules/meeting/components/HistoryMenu';

import { QueryProvider } from './providers/query-provider';

export const metadata: Metadata = {
  title: 'AI 회의실',
  description: 'Claude, Gemini, Muse가 아이디어 회의를 하고 기획안을 만든다',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className="antialiased">
      <body className="flex min-h-dvh flex-col text-[15px] leading-[1.65] break-keep wrap-anywhere text-label lg:h-dvh">
        <QueryProvider>
          <header className="flex items-center gap-2 border-b border-separator px-4 py-3">
            <h1 className="mr-auto text-xl leading-snug font-bold">
              <Link href="/">AI 회의실</Link>
            </h1>
            <HistoryMenu />
            <Link href="/" className={buttonClass()}>
              새 회의
            </Link>
          </header>
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}
