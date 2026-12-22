import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

// Every public page renders the site header with its full navigation, so a
// keyboard user had to Tab through every header link on every page before
// reaching the content. The locale layout must offer a skip link as the
// first focusable element, and every page-level <main> must be its target.
const MAIN_FILES = [
  'app/[locale]/blocks/page.tsx',
  'app/[locale]/components/layout.tsx',
  'app/[locale]/dependencies/page.tsx',
  'app/[locale]/guide/page.tsx',
  'app/[locale]/icons/page.tsx',
  'app/[locale]/layout/page.tsx',
  'app/[locale]/motion/page.tsx',
  'app/[locale]/patterns/page.tsx',
  'app/[locale]/principles/page.tsx',
  'app/[locale]/recipes/page.tsx',
  'app/[locale]/studio/page.tsx',
  'app/[locale]/themes/page.tsx',
  'app/[locale]/tokens/page.tsx',
  'app/[locale]/not-found.tsx',
  'components/home/HomePage.tsx',
  'components/blocks/BlockDetailPageContent.tsx',
];

describe('skip to content', () => {
  it('locale layout renders a localized skip link before the page', () => {
    const layout = read('app/[locale]/layout.tsx');
    expect(layout).toContain('href="#main-content"');
    expect(layout.indexOf('href="#main-content"')).toBeLessThan(
      layout.indexOf('{children}'),
    );
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = JSON.parse(read(`messages/${locale}.json`));
      expect(messages.accessibility?.skipToContent, locale).toBeTruthy();
    }
  });

  it('every page-level main is the skip target and can receive focus', () => {
    const missing = MAIN_FILES.filter(
      (file) => !/<main[^>]*id="main-content"[^>]*tabIndex=\{-1\}/.test(read(file)),
    );
    expect(missing).toEqual([]);
  });
});
