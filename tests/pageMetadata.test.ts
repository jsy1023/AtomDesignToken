import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const localeDir = path.join(root, 'app/[locale]');

// Client-component pages cannot export metadata, so a route counts as
// covered when either its page or a sibling server layout exports
// generateMetadata. Without one, the tab/search title silently falls
// back to the homepage title from app/[locale]/layout.tsx.
describe('per-page metadata', () => {
  it('every top-level route declares its own metadata', () => {
    const missing: string[] = [];
    for (const entry of fs.readdirSync(localeDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      // Dynamic segments ([...rest] 404 catch-all) are not public pages;
      // their metadata comes from not-found.tsx.
      if (entry.name.startsWith('[')) continue;
      const dir = path.join(localeDir, entry.name);
      if (!fs.existsSync(path.join(dir, 'page.tsx'))) continue;
      const covered = ['page.tsx', 'layout.tsx'].some((file) => {
        const filePath = path.join(dir, file);
        return (
          fs.existsSync(filePath) &&
          /export (async )?function generateMetadata|export const metadata/.test(
            fs.readFileSync(filePath, 'utf8'),
          )
        );
      });
      if (!covered) missing.push(entry.name);
    }
    expect(missing).toEqual([]);
  });

  it('localized titles are distinct per page and locale, sourced from messages', async () => {
    const { localizedPageMetadata } = await import('../lib/i18n/pageMetadata');
    const pages = [
      'tokens',
      'patterns',
      'principles',
      'motion',
      'dependencies',
      'icons',
      'layout',
      'blocks',
    ] as const;
    for (const locale of ['ko', 'en', 'ja']) {
      const titles = pages.map((page) => localizedPageMetadata(locale, page).title);
      expect(new Set(titles).size, `${locale} titles`).toBe(pages.length);
      for (const page of pages) {
        const meta = localizedPageMetadata(locale, page);
        expect(meta.title).toContain('AtomSystem');
        expect(typeof meta.description).toBe('string');
        expect((meta.description as string).length).toBeGreaterThan(10);
      }
    }
    // Unknown locales fall back to Korean, matching i18n/request.ts.
    expect(localizedPageMetadata('fr', 'tokens').title).toBe(
      localizedPageMetadata('ko', 'tokens').title,
    );
  });
});
