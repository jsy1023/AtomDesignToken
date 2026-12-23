import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { INITIAL_PALETTE_VARIABLES } from '../lib/data/studioData';
import type { StudioTheme } from '../lib/data/themeData';
import {
  THEME_MOODS,
  THEME_SLOT_KEYS,
  exportThemeJson,
  generateThemeSlots,
  oppositeModeTheme,
  parseThemeJson,
  slotContrasts,
} from '../lib/services/themeBuilder';

// Sprint 4: the 16-dropdown theme modal is replaced by a full-screen
// split builder. One seed color + mood + mode must derive all 16 slots
// bound to palette tokens with AA contrast, and single-theme JSON
// import/export must validate instead of trusting the file.
describe('studio theme builder (Sprint 4)', () => {
  const palette = INITIAL_PALETTE_VARIABLES;

  it('generates all 16 slots bound to palette tokens for every mood/mode', () => {
    for (const mood of THEME_MOODS) {
      for (const mode of ['light', 'dark'] as const) {
        const { bindings, colors } = generateThemeSlots('#7c3aed', mood, mode, palette);
        for (const slot of THEME_SLOT_KEYS) {
          expect(bindings[slot], `${mood}/${mode}/${slot}`).toMatch(/^--atom-/);
          expect(colors[slot], `${mood}/${mode}/${slot}`).toMatch(/^#[0-9a-f]{6}$/i);
        }
      }
    }
  });

  it('keeps every slot contrast pair passing for bright and dark seeds', () => {
    const seeds = ['#7c3aed', '#f59e0b', '#facc15', '#10b981', '#ef4444', '#3182f6', '#111827'];
    for (const seed of seeds) {
      for (const mood of THEME_MOODS) {
        for (const mode of ['light', 'dark'] as const) {
          const { colors } = generateThemeSlots(seed, mood, mode, palette);
          const failing = slotContrasts(colors).filter((c) => !c.pass);
          expect(
            failing,
            `${seed} ${mood} ${mode}: ${failing.map((f) => `${f.slot}=${f.ratio}`).join(', ')}`
          ).toEqual([]);
        }
      }
    }
  });

  it('mood changes the generated surfaces/radius direction', () => {
    const minimal = generateThemeSlots('#2563eb', 'minimal', 'light', palette);
    const soft = generateThemeSlots('#2563eb', 'soft', 'light', palette);
    expect(soft.colors.bgSecondary).not.toBe(minimal.colors.bgSecondary);
  });

  it('opposite-mode pair flips mode and keeps AA contrast', () => {
    const { bindings, colors } = generateThemeSlots('#7c3aed', 'minimal', 'light', palette);
    const theme: StudioTheme = {
      id: 'violet-brand',
      name: 'Violet Brand',
      description: '',
      mode: 'light',
      category: 'custom',
      brandColor: '#7c3aed',
      borderRadius: '8px',
      isCustom: true,
      paletteBindings: bindings,
      colors,
    };
    const pair = oppositeModeTheme(theme, palette);
    expect(pair.mode).toBe('dark');
    expect(pair.id).toBe('violet-brand-dark');
    expect(slotContrasts(pair.colors as Record<(typeof THEME_SLOT_KEYS)[number], string>).filter((c) => !c.pass)).toEqual([]);
  });

  it('export/import round-trips a theme and uniquifies colliding ids', () => {
    const { bindings, colors } = generateThemeSlots('#10b981', 'soft', 'dark', palette);
    const theme: StudioTheme = {
      id: 'mint-dark',
      name: 'Mint Dark',
      description: 'round trip',
      mode: 'dark',
      category: 'custom',
      brandColor: '#10b981',
      borderRadius: '16px',
      fontFamily: "'Inter', sans-serif",
      componentTypes: { button: 'soft' },
      isCustom: true,
      paletteBindings: bindings,
      colors,
    };
    const parsed = parseThemeJson(exportThemeJson(theme), ['mint-dark']);
    expect('theme' in parsed).toBe(true);
    if ('theme' in parsed) {
      expect(parsed.theme.id).toBe('mint-dark-2');
      expect(parsed.theme.colors).toEqual(colors);
      expect(parsed.theme.paletteBindings).toEqual(bindings);
      expect(parsed.theme.componentTypes).toEqual({ button: 'soft' });
    }
  });

  it('import rejects malformed JSON, missing slots, and non-hex colors', () => {
    expect(parseThemeJson('not json', [])).toEqual({ error: 'invalid-json' });
    expect(parseThemeJson('{"name":"x","mode":"light","colors":{}}', [])).toEqual({
      error: 'invalid-color:primary',
    });
    const { colors } = generateThemeSlots('#2563eb', 'minimal', 'light', palette);
    const bad = JSON.stringify({
      name: 'Bad',
      mode: 'light',
      colors: { ...colors, primary: 'red; } body { display:none' },
    });
    expect(parseThemeJson(bad, [])).toEqual({ error: 'invalid-color:primary' });
  });

  it('import drops non-token bindings instead of storing them', () => {
    const { colors } = generateThemeSlots('#2563eb', 'minimal', 'light', palette);
    const parsed = parseThemeJson(
      JSON.stringify({
        name: 'Sneaky',
        mode: 'light',
        colors,
        paletteBindings: { primary: '--atom-palette-blue-800', bgPrimary: 'evil' },
      }),
      []
    );
    expect('theme' in parsed).toBe(true);
    if ('theme' in parsed) {
      expect(parsed.theme.paletteBindings).toEqual({
        primary: '--atom-palette-blue-800',
      });
    }
  });

  it('builder replaces the modal in the theme manager workspace', () => {
    const root = process.cwd();
    const manager = fs.readFileSync(
      path.join(root, 'components/studio/StudioThemeManager.tsx'),
      'utf8'
    );
    expect(manager).toContain('<ThemeBuilder');
    expect(manager).not.toContain('StudioThemeEditorModal');
    expect(
      fs.existsSync(path.join(root, 'components/studio/StudioThemeEditorModal.tsx'))
    ).toBe(false);
    const builder = fs.readFileSync(
      path.join(root, 'components/studio/themeManager/ThemeBuilder.tsx'),
      'utf8'
    );
    expect(builder).toContain("useState<'simple' | 'advanced'>('simple')");
    expect(builder).toContain('generateThemeSlots');
    expect(builder).toContain('slotContrasts');
    expect(builder).toContain('<ThemePreviewPane');
    for (const rel of [
      'components/studio/themeManager/ThemeBuilder.tsx',
      'components/studio/themeManager/ThemePreviewPane.tsx',
    ]) {
      const lines = fs.readFileSync(path.join(root, rel), 'utf8').split('\n').length;
      expect(lines, rel).toBeLessThanOrEqual(500);
    }
  });
});
