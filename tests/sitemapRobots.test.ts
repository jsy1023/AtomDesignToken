import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import sitemap from '../app/sitemap';
import robots from '../app/robots';
import { GALLERY_COMPONENTS } from '../lib/data/components';
import { BLOCKS_COLLECTION } from '../lib/data/blocks';

const root = process.cwd();
const SITE = 'https://system.atomground.com';
const LOCALES = ['ko', 'en', 'ja'];

// Without app/sitemap.ts + app/robots.ts, search engines only find the
// homepage and cannot tell the ko/en/ja copies of each page apart.
describe('sitemap and robots', () => {
  it('lists every top-level route in every locale with hreflang alternates', () => {
    const entries = sitemap();
    const urls = new Set(entries.map((e) => e.url));
    const routes = fs
      .readdirSync(path.join(root, 'app/[locale]'), { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          // Dynamic segments ([...rest] 404 catch-all) are not public routes.
          !entry.name.startsWith('[') &&
          fs.existsSync(path.join(root, 'app/[locale]', entry.name, 'page.tsx')),
      )
      .map((entry) => entry.name);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of ['', ...routes]) {
      for (const locale of LOCALES) {
        const url = `${SITE}/${locale}${route ? `/${route}` : ''}`;
        expect(urls.has(url), url).toBe(true);
      }
      const entry = entries.find(
        (e) => e.url === `${SITE}/ko${route ? `/${route}` : ''}`,
      );
      const languages = entry?.alternates?.languages ?? {};
      for (const locale of LOCALES) {
        expect((languages as Record<string, string>)[locale]).toBe(
          `${SITE}/${locale}${route ? `/${route}` : ''}`,
        );
      }
    }
  });

  it('lists component and block detail pages from the registry data', () => {
    const urls = new Set(sitemap().map((e) => e.url));
    for (const comp of GALLERY_COMPONENTS) {
      expect(urls.has(`${SITE}/ko/components/${comp.id}`), comp.id).toBe(true);
    }
    for (const block of BLOCKS_COLLECTION) {
      expect(urls.has(`${SITE}/ko/blocks/${block.id}`), block.id).toBe(true);
    }
    // No duplicates, no API routes.
    expect(urls.size).toBe(sitemap().length);
    for (const url of urls) expect(url).not.toContain('/api/');
  });

  it('locales mirror i18n/routing.ts', () => {
    const routing = fs.readFileSync(path.join(root, 'i18n/routing.ts'), 'utf8');
    for (const locale of LOCALES) expect(routing).toContain(`'${locale}'`);
  });

  it('robots allows crawling and points at the sitemap', () => {
    const result = robots();
    expect(result.sitemap).toBe(`${SITE}/sitemap.xml`);
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    expect(rules.some((rule) => rule.allow === '/')).toBe(true);
    expect(
      rules.some((rule) =>
        [rule.disallow].flat().some((p) => p?.startsWith('/api')),
      ),
    ).toBe(true);
  });
});
