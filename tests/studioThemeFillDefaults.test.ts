import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { INITIAL_PALETTE_VARIABLES } from '../lib/data/studioData';
import { generateThemeSlots } from '../lib/services/themeBuilder';

// Confirmed 2026-12-16: white-text fill colors are primary blue.600,
// success emerald.700, danger rose.600, warning amber.700 (AA). Studio
// defaults/fallbacks/resets must not silently revert a new theme to the
// 500 steps. Palette choices a user explicitly picks stay untouched.
describe('studio theme fill-color defaults', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
  it('builder-generated default theme uses AA fill steps, never 500 steps', () => {
    // Sprint 4 replaced the modal defaults with seed generation; the
    // generated primary/status fills must stay at the confirmed AA
    // steps (or darker), not revert to the 500 steps.
    const { bindings } = generateThemeSlots(
      '#2563eb',
      'minimal',
      'light',
      INITIAL_PALETTE_VARIABLES
    );
    for (const slot of ['primary', 'statusSuccess', 'statusDanger', 'statusWarning'] as const) {
      expect(bindings[slot], slot).not.toMatch(/-500$/);
    }
    expect(bindings.statusSuccess).toMatch(/emerald-(700|800|900)$/);
    expect(bindings.statusDanger).toMatch(/rose-(600|700|800|900)$/);
    expect(bindings.statusWarning).toMatch(/amber-(700|800|900)$/);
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
