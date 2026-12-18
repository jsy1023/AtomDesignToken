import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_STUDIO_THEMES } from '@/lib/data/themeData';
import {
  contrastRatio,
  onPrimaryColor,
  relativeLuminance,
} from '@/lib/services/onPrimary';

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

  it('mode filter sits beside the category filter with registry counts', () => {
    const gallery = readFileSync(galleryPath, 'utf8');
    expect(gallery).toContain('data-testid="theme-mode-filter"');
    expect(gallery).toContain("theme.mode !== mode");
    expect(gallery).toContain('data-theme-mode={theme.mode}');
    const light = INITIAL_STUDIO_THEMES.filter((t) => t.mode === 'light').length;
    const dark = INITIAL_STUDIO_THEMES.filter((t) => t.mode === 'dark').length;
    expect(light + dark).toBe(INITIAL_STUDIO_THEMES.length);
    expect(light).toBeGreaterThan(0);
    expect(dark).toBeGreaterThan(0);
  });

  it('onPrimary picks the higher-contrast of #ffffff / #111111 for every theme', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1);
    expect(relativeLuminance('#000000')).toBeCloseTo(0);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(onPrimaryColor('#ffffff')).toBe('#111111');
    expect(onPrimaryColor('#000000')).toBe('#ffffff');
    expect(onPrimaryColor('#facc15')).toBe('#111111');
    expect(onPrimaryColor('not-a-color')).toBe('#ffffff');
    for (const theme of INITIAL_STUDIO_THEMES) {
      const picked = onPrimaryColor(theme.colors.primary);
      expect(['#ffffff', '#111111'], theme.id).toContain(picked);
      const other = picked === '#ffffff' ? '#111111' : '#ffffff';
      expect(
        contrastRatio(theme.colors.primary, picked)!,
        theme.id,
      ).toBeGreaterThanOrEqual(contrastRatio(theme.colors.primary, other)!);
      // The better of the two is always at least large-text AA (3:1).
      expect(contrastRatio(theme.colors.primary, picked)!, theme.id).toBeGreaterThanOrEqual(3);
    }
    const gallery = readFileSync(galleryPath, 'utf8');
    expect(gallery).toContain('color: onPrimaryColor(c.primary)');
    expect(gallery).not.toContain('color: c.bgPrimary');
  });

  it('keeps themes copy in ko/en/ja dictionaries with identical keys', () => {
    const [ko, en, ja] = messages.map((m) => keys(m.themes).sort());
    expect(ko.length).toBeGreaterThan(10);
    expect(en).toEqual(ko);
    expect(ja).toEqual(ko);
  });
});
