'use client';

import ko from '../messages/ko.json';
import { Button } from '@/components/ui';
import './globals.css';
import '../css/atom-ui.css';

/**
 * Global error fallback for failures in the locale layout itself.
 * global-error replaces the root layout, so this page owns html/body
 * and cannot rely on the intl provider: copy uses the default locale
 * (ko) and offers every locale home, mirroring app/not-found.tsx.
 */
const LOCALE_HOMES = [
  { href: '/ko', label: '한국어' },
  { href: '/en', label: 'English' },
  { href: '/ja', label: '日本語' },
] as const;

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-(--bg-primary) text-(--text-primary) antialiased">
        <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-start gap-4">
          <p className="text-sm font-semibold tracking-wide text-(--text-secondary)">
            {ko.errorPage.eyebrow}
          </p>
          <h1 className="text-4xl font-bold">{ko.errorPage.title}</h1>
          <p className="text-lg text-(--text-secondary)">
            {ko.errorPage.description}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary" onClick={() => reset()}>
              {ko.errorPage.retry}
            </Button>
            {LOCALE_HOMES.map((home) => (
              <Button key={home.href} href={home.href} variant="secondary">
                {home.label}
              </Button>
            ))}
          </div>
        </main>
      </body>
    </html>
  );
}
