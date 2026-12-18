import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_STUDIO_THEMES } from '@/lib/data/themeData';

const root = process.cwd();
const pagePath = join(root, 'app/[locale]/themes/page.tsx');
const galleryPath = join(root, 'components/themes/ThemeGallery.tsx');
const messages = ['ko', 'en', 'ja'].map((l) =>
  JSON.parse(readFileSync(join(root, `messages/${l}.json`), 'utf8')),
);

function keys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    keys(v, prefix ? `${prefix}.${k}` : k),
  );
}

describe('Phase 2 /themes gallery', () => {
  it('exposes every registered theme and each id works with theme --set', () => {
    const doc = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8'));
    const presetIds = Object.keys(doc.theme.presets).sort();
    const galleryIds = INITIAL_STUDIO_THEMES.map((t) => t.id).sort();
    expect(galleryIds).toEqual(presetIds);
    expect(galleryIds.length).toBeGreaterThanOrEqual(80);
  });

  it('has a public /themes page rendering the gallery with the site header', () => {
    expect(existsSync(pagePath)).toBe(true);
    const page = readFileSync(pagePath, 'utf8');
    expect(page).toContain('ThemeGallery');
    expect(page).toContain('Header');
    expect(page).not.toContain('LocalOnlyGuard');
  });

  it('filters by category, searches, applies live, copies --set, downloads tokens/css', () => {
    expect(existsSync(galleryPath)).toBe(true);
    const gallery = readFileSync(galleryPath, 'utf8');
    expect(gallery).toContain('INITIAL_STUDIO_THEMES');
    expect(gallery).toContain('data-testid="theme-gallery-search"');
    expect(gallery).toContain('data-theme-preview={theme.id}');
    expect(gallery).toContain('applyFullTheme(studioThemeToThemeConfig(theme))');
    expect(gallery).toContain('npx atomsystem theme --set=${theme.id}');
    expect(gallery).toContain("downloadThemeFile(theme, 'tokens')");
    expect(gallery).toContain("downloadThemeFile(theme, 'css')");
    expect(gallery).toContain('exportToTokensJson');
    expect(gallery).toContain('exportToCSS');
    // flat design guardrails
    expect(gallery).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)/);
    expect(gallery).not.toMatch(/<(button|input|select|textarea|table)[\s>]/);
  });

  it('keeps themes copy in ko/en/ja dictionaries with identical keys', () => {
    const [ko, en, ja] = messages.map((m) => keys(m.themes).sort());
    expect(ko.length).toBeGreaterThan(10);
    expect(en).toEqual(ko);
    expect(ja).toEqual(ko);
  });
});
