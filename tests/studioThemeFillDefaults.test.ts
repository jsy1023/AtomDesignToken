import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Confirmed 2026-12-16: white-text fill colors are primary blue.600,
// success emerald.700, danger rose.600, warning amber.700 (AA). Studio
// defaults/fallbacks/resets must not silently revert a new theme to the
// 500 steps. Palette choices a user explicitly picks stay untouched.
describe('studio theme fill-color defaults', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
  const modal = read('components/studio/StudioThemeEditorModal.tsx');

  it('modal initial, fallback, and reset values use the confirmed AA steps', () => {
    const confirmed: Array<[string, string]> = [
      ['formPrimaryPalId', '--atom-palette-blue-600'],
      ['formPrimaryHoverPalId', '--atom-palette-blue-700'],
      ['formStatusSuccessPalId', '--atom-palette-emerald-700'],
      ['formStatusDangerPalId', '--atom-palette-rose-600'],
      ['formStatusWarningPalId', '--atom-palette-amber-700'],
    ];
    for (const [setter, token] of confirmed) {
      const occurrences = modal.split(token).length - 1;
      // useState initial + edit fallback + create reset
      expect(occurrences, `${setter} ${token}`).toBeGreaterThanOrEqual(3);
    }
    for (const stale of [
      '--atom-palette-blue-500',
      '--atom-palette-emerald-500',
      '--atom-palette-rose-500',
      '--atom-palette-amber-500',
    ]) {
      expect(modal, stale).not.toContain(stale);
    }
  });

  it('switch preview fallback fill uses primary blue-600', () => {
    const form = read('components/studio/previews/FormStudioPreviews.tsx');
    expect(form).toContain("b.activeBackground || '--atom-palette-blue-600'");
    expect(form).not.toContain('--atom-palette-blue-500');
  });

  it('tokens hero notation matches the accent-primary step', () => {
    const hero = read('components/tokens/TokensHeroSection.tsx');
    expect(hero).toContain('blue-600: var(--accent-primary)');
    expect(hero).not.toContain('blue-500: var(--accent-primary)');
  });
});
