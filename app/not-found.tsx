import type { Metadata } from 'next';
import ko from '../messages/ko.json';
import './globals.css';
import '../css/atom-ui.css';

/**
 * Global 404 fallback for routes outside the [locale] segment. The root
 * layout renders children only, so this page owns html/body. Copy uses
 * the default locale (ko) and offers every locale home.
 */
export const metadata: Metadata = {
  title: `${ko.notFound.title} | AtomSystem`,
  description: ko.notFound.description,
  robots: { index: false, follow: false },
};

const LOCALE_HOMES = [
  { href: '/ko', label: '한국어' },
  { href: '/en', label: 'English' },
  { href: '/ja', label: '日本語' },
] as const;

export default function GlobalNotFound() {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-(--bg-primary) text-(--text-primary) antialiased">
        <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-start gap-4">
          <p className="text-sm font-semibold tracking-wide text-(--text-secondary)">
            404
          </p>
          <h1 className="text-4xl font-bold">{ko.notFound.title}</h1>
          <p className="text-lg text-(--text-secondary)">
            {ko.notFound.description}
          </p>
          <nav aria-label="Language" className="flex flex-wrap gap-3 pt-2">
            {LOCALE_HOMES.map((home) => (
              <a
                key={home.href}
                href={home.href}
                className="rounded-(--radius) border border-(--border-subtle) px-4 py-2 text-sm font-medium hover:border-(--border-strong)"
              >
                {home.label}
              </a>
            ))}
          </nav>
        </main>
      </body>
    </html>
  );
}
