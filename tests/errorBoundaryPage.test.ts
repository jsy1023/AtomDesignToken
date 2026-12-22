import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const LOCALES = ['ko', 'en', 'ja'] as const;
const KEYS = ['eyebrow', 'title', 'description', 'retry', 'home'] as const;

// Without an error boundary, a runtime error in any page falls through
// to the default Next.js error screen: English-only, unstyled, and the
// only recovery is a manual reload — in every locale.
describe('localized error boundary', () => {
  it('has errorPage copy in every locale dictionary', () => {
    for (const locale of LOCALES) {
      const messages = JSON.parse(
        fs.readFileSync(path.join(root, `messages/${locale}.json`), 'utf8'),
      );
      for (const key of KEYS) {
        expect(messages.errorPage?.[key], `${locale}.errorPage.${key}`).toBeTruthy();
      }
    }
  });

  it('renders inside the locale layout with retry and a way home', () => {
    const file = path.join(root, 'app/[locale]/error.tsx');
    expect(fs.existsSync(file)).toBe(true);
    const source = fs.readFileSync(file, 'utf8');
    // Error boundaries must be client components and receive reset().
    expect(source).toContain("'use client'");
    expect(source).toContain("useTranslations('errorPage')");
    expect(source).toContain('onClick={() => reset()}');
    expect(source).toContain('href={`/${locale}`}');
    expect(source).toContain('id="main-content"');
    // Flat semantic tokens only: no raw hex, no shadow utilities.
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(source).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)\b/);
  });

  it('has a global fallback when the locale layout itself fails', () => {
    const file = path.join(root, 'app/global-error.tsx');
    expect(fs.existsSync(file)).toBe(true);
    const source = fs.readFileSync(file, 'utf8');
    expect(source).toContain("'use client'");
    // global-error replaces the root layout, so it owns html/body and
    // cannot rely on the intl provider; copy comes from the default
    // locale dictionary and every locale home is offered.
    expect(source).toContain('<html');
    expect(source).toContain('<body');
    expect(source).toContain('ko.errorPage');
    expect(source).toContain('onClick={() => reset()}');
    for (const locale of LOCALES) {
      expect(source, locale).toContain(`'/${locale}'`);
    }
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(source).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)\b/);
  });
});
