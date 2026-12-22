import type { Metadata } from 'next';
import ko from '../../messages/ko.json';
import en from '../../messages/en.json';
import ja from '../../messages/ja.json';
import { withLocalizedAlternates } from './socialMetadata';

/**
 * Server-only page metadata for routes whose page is a client component
 * (client pages cannot export generateMetadata, so each such route gets a
 * thin server layout.tsx that delegates here).
 *
 * Titles/descriptions are read from the same messages/*.json dictionary
 * the pages render from — no second copy of the copy to drift. Without
 * this, those routes inherit the homepage title/description from
 * app/[locale]/layout.tsx in tabs and search results.
 */
const MESSAGES: Record<string, unknown> = { ko, en, ja };

export type MetadataPage =
  | 'tokens'
  | 'patterns'
  | 'principles'
  | 'motion'
  | 'dependencies'
  | 'icons'
  | 'layout'
  | 'blocks';

// [title path, description path] inside messages/<locale>.json.
const PAGE_COPY: Record<MetadataPage, [string, string]> = {
  tokens: ['tokens.title', 'tokens.description'],
  patterns: ['nav.patterns', 'home.patternsDesc'],
  principles: ['principles.title', 'home.principlesDesc'],
  motion: ['motion.title', 'motion.description'],
  dependencies: ['dependencies.title', 'dependencies.description'],
  icons: ['nav.icons', 'nav.subDescriptions./icons'],
  layout: ['layoutPage.title', 'layoutPage.description'],
  blocks: ['blocks.title', 'blocks.description'],
};

function lookup(messages: unknown, path: string): string {
  let current: unknown = messages;
  for (const key of path.split('.')) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

export function localizedPageMetadata(locale: string, page: MetadataPage): Metadata {
  // Unknown locales fall back to Korean, matching i18n/request.ts.
  const messages = MESSAGES[locale] ?? ko;
  const [titlePath, descriptionPath] = PAGE_COPY[page];
  return withLocalizedAlternates(
    {
      title: `${lookup(messages, titlePath)} | AtomSystem`,
      description: lookup(messages, descriptionPath),
    },
    locale,
    page,
  );
}
