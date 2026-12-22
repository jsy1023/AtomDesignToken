import { notFound } from 'next/navigation';

/**
 * Catch-all for unknown paths under a locale. Without it, unmatched
 * URLs skip app/[locale]/not-found.tsx and render the root fallback,
 * losing the locale layout, language, and navigation.
 */
export default function CatchAllPage() {
  notFound();
}
