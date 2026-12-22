import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INITIAL_STUDIO_THEMES,
  STARTER_BRAND_PRESETS,
  starterPresetSwatchColor,
} from '../lib/data/themeData';

// The onboarding wizard shows a color dot per starter preset and applies
// that theme on click. If the dot is a hardcoded hex that disagrees with
// the theme's resolved tokens, the user picks one color and ships another
// (violet dot was #7c3aed while violet-tech primary resolves to purple.500
// #8b5cf6; midnight dot was #18181b while its bgPrimary is pure black).
describe('onboarding starter preset swatches', () => {
  it('every starter preset id resolves to a registered theme', () => {
    const ids = new Set(INITIAL_STUDIO_THEMES.map((t) => t.id));
    for (const preset of STARTER_BRAND_PRESETS) {
      expect(ids.has(preset.id), preset.id).toBe(true);
    }
  });

  it('swatch color is the applied theme color, not a stale hardcoded hex', () => {
    const byId = new Map(INITIAL_STUDIO_THEMES.map((t) => [t.id, t]));
    for (const preset of STARTER_BRAND_PRESETS) {
      const theme = byId.get(preset.id)!;
      const expected =
        theme.mode === 'dark' ? theme.colors.bgPrimary : theme.colors.primary;
      expect(starterPresetSwatchColor(theme), preset.id).toBe(expected);
    }
    expect(starterPresetSwatchColor(byId.get('violet-tech'))).toBe('#8b5cf6');
    expect(starterPresetSwatchColor(byId.get('midnight-black'))).toBe('#000000');
    expect(starterPresetSwatchColor(undefined)).toBe('var(--accent-primary)');
  });

  it('wizard does not hardcode starter preset hexes', () => {
    const wizard = readFileSync(
      join(process.cwd(), 'components/studio/onboarding/StudioOnboardingWizard.tsx'),
      'utf8',
    );
    expect(wizard).not.toContain('#7c3aed');
    expect(wizard).not.toContain('#18181b');
    expect(wizard).toContain('starterPresetSwatchColor');
  });
});
