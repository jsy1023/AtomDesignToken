import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SITE_URL, withLocalizedAlternates } from '../lib/i18n/socialMetadata';
import { localizedPageMetadata } from '../lib/i18n/pageMetadata';

const root = process.cwd();
const SITE = 'https://system.atomground.com';

// Sitemap hreflang exists, but no page emitted canonical/hreflang or
// OpenGraph/Twitter tags, so shared links previewed bare and search
// engines saw no in-page translation links. Components/themes/recipes
// also had no description and inherited the homepage one.
describe('localized social metadata', () => {
  it('adds canonical, hreflang, OpenGraph and Twitter for a route', () => {
    const meta = withLocalizedAlternates(
      { title: 'T', description: 'D' },
      'en',
      'themes',
    );
    expect(SITE_URL).toBe(SITE);
    expect(meta.alternates?.canonical).toBe(`${SITE}/en/themes`);
    expect(meta.alternates?.languages).toEqual({
      ko: `${SITE}/ko/themes`,
      en: `${SITE}/en/themes`,
      ja: `${SITE}/ja/themes`,
      'x-default': `${SITE}/ko/themes`,
    });
    expect(meta.openGraph).toMatchObject({
      title: 'T',
      description: 'D',
      url: `${SITE}/en/themes`,
      siteName: 'AtomDesignToken',
      locale: 'en_US',
      type: 'website',
    });
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'T',
      description: 'D',
    });
  });

  it('handles the homepage route and unknown locale fallback', () => {
    const meta = withLocalizedAlternates({ title: 'T' }, 'fr', '');
    expect(meta.alternates?.canonical).toBe(`${SITE}/ko`);
    expect(meta.openGraph).toMatchObject({ locale: 'ko_KR' });
  });

  it('client-page metadata carries its own route alternates', () => {
    const meta = localizedPageMetadata('ja', 'tokens');
    expect(meta.alternates?.canonical).toBe(`${SITE}/ja/tokens`);
    expect(meta.openGraph).toMatchObject({ title: meta.title });
  });

  it('every generateMetadata site uses the helper and has a description', () => {
    const files = [
      'app/[locale]/layout.tsx',
      'app/[locale]/components/page.tsx',
      'app/[locale]/themes/page.tsx',
      'app/[locale]/recipes/page.tsx',
      'app/[locale]/guide/page.tsx',
      'app/[locale]/studio/page.tsx',
      'app/[locale]/components/[id]/page.tsx',
      'app/[locale]/blocks/[id]/page.tsx',
      'lib/i18n/pageMetadata.ts',
    ];
    for (const file of files) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source, file).toContain('withLocalizedAlternates');
    }
    for (const file of files.slice(1, 4)) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source, file).toContain('description:');
    }
  });
});
