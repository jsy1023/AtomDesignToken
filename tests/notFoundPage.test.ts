import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const LOCALES = ['ko', 'en', 'ja'] as const;
const KEYS = ['title', 'description', 'home', 'components', 'guide'] as const;

// Without a not-found page, unknown routes and unknown component/block
// ids fall through to the default Next.js 404: English-only, unstyled,
// no navigation back into the site, in every locale.
describe('localized not-found page', () => {
  it('has notFound copy in every locale dictionary', () => {
    for (const locale of LOCALES) {
      const messages = JSON.parse(
        fs.readFileSync(path.join(root, `messages/${locale}.json`), 'utf8'),
      );
      for (const key of KEYS) {
        expect(messages.notFound?.[key], `${locale}.notFound.${key}`).toBeTruthy();
      }
    }
  });

  it('renders inside the locale layout with localized copy and recovery links', () => {
    const file = path.join(root, 'app/[locale]/not-found.tsx');
    expect(fs.existsSync(file)).toBe(true);
    const source = fs.readFileSync(file, 'utf8');
    expect(source).toContain("getTranslations('notFound')");
    expect(source).toContain('<Header');
    for (const href of ['`/${locale}`', '`/${locale}/components`', '`/${locale}/guide`']) {
      expect(source, href).toContain(`href={${href}}`);
    }
    // Flat semantic tokens only: no raw hex, no shadow utilities.
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(source).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)\b/);
  });

  it('routes unknown locale paths into the localized 404 via catch-all', () => {
    // Unmatched URLs otherwise skip [locale]/not-found.tsx entirely and
    // render the root fallback with the wrong language (verified live).
    const file = path.join(root, 'app/[locale]/[...rest]/page.tsx');
    expect(fs.existsSync(file)).toBe(true);
    expect(fs.readFileSync(file, 'utf8')).toContain('notFound()');
  });

  it('has a global fallback for routes outside the locale segment', () => {
    const file = path.join(root, 'app/not-found.tsx');
    expect(fs.existsSync(file)).toBe(true);
    const source = fs.readFileSync(file, 'utf8');
    // Root layout renders children only, so the fallback owns html/body
    // and offers every locale home.
    expect(source).toContain('<html');
    expect(source).toContain('<body');
    for (const locale of LOCALES) {
      expect(source, locale).toContain(`'/${locale}'`);
    }
  });
});
