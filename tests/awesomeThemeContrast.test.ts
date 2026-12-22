import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AWESOME_DESIGN_MD_THEMES } from '../lib/data/awesomeThemes';

// The 74 DESIGN.md themes are exported public API (atomsystem/themes) and
// applying one writes textSecondary/textMuted straight into
// --text-secondary/--text-muted via themeEngine. The generator fallbacks
// (#8b95a1 secondary / #b0b8c1 muted on light, #5c6470 muted on dark) and
// several extracted brand grays sat below WCAG AA on the theme's own
// backgrounds, so secondary labels were unreadable on apply.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// tokens/tokens.json carries the same 74 themes as presets (plus 8 core);
// `atomsystem theme --set <id>` applies from there, so the preset copies
// must meet the same bar and stay in sync with the generated data.
interface PresetTokens {
  [key: string]: { $value: string } | undefined;
}

function loadPresets(): Array<{ id: string; color: Record<string, string> }> {
  const doc = JSON.parse(
    readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'),
  ) as Record<string, unknown>;
  const find = (node: unknown): Record<string, { tokens: PresetTokens }> | null => {
    if (!node || typeof node !== 'object') return null;
    const record = node as Record<string, unknown>;
    const presets = record.presets as Record<string, { tokens?: PresetTokens }> | undefined;
    if (presets && Object.values(presets).some((preset) => preset?.tokens)) {
      return presets as Record<string, { tokens: PresetTokens }>;
    }
    for (const value of Object.values(record)) {
      const found = find(value);
      if (found) return found;
    }
    return null;
  };
  const presets = find(doc);
  if (!presets) throw new Error('theme presets not found in tokens/tokens.json');
  // Core presets reference the palette ({palette.color.gray.700}); resolve
  // those refs so every preset is checked on its effective colors.
  const resolve = (value: string): string => {
    const ref = value.match(/^\{(.+)\}$/)?.[1];
    if (!ref) return value;
    let node: unknown = doc;
    for (const part of ref.split('.')) {
      node = (node as Record<string, unknown> | undefined)?.[part];
    }
    const resolved = (node as { $value?: string } | undefined)?.$value;
    if (!resolved) throw new Error(`unresolved token reference ${value}`);
    return resolve(resolved);
  };
  return Object.entries(presets).map(([id, preset]) => ({
    id,
    color: Object.fromEntries(
      Object.entries(preset.tokens).map(([key, token]) => [key, resolve(token?.$value ?? '')]),
    ),
  }));
}

const tokenPresets = loadPresets();

describe('awesome DESIGN.md theme text contrast', () => {
  it.each(AWESOME_DESIGN_MD_THEMES)(
    '$id primary/secondary text meets WCAG AA on both backgrounds',
    ({ color }) => {
      for (const bg of [color.bgPrimary, color.bgSecondary]) {
        expect(contrast(color.textPrimary, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(color.textSecondary, bg)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it.each(AWESOME_DESIGN_MD_THEMES)(
    '$id muted text stays legible (>= 3:1) on both backgrounds',
    ({ color }) => {
      for (const bg of [color.bgPrimary, color.bgSecondary]) {
        expect(contrast(color.textMuted, bg)).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it.each(tokenPresets)(
    'tokens.json preset $id text meets the same contrast bar',
    ({ color }) => {
      for (const bg of [color.bgPrimary, color.bgSecondary]) {
        expect(contrast(color.textPrimary, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(color.textSecondary, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(color.textMuted, bg)).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it('tokens.json preset text colors match the generated theme data', () => {
    const presetById = new Map(tokenPresets.map((preset) => [preset.id, preset.color]));
    for (const theme of AWESOME_DESIGN_MD_THEMES) {
      const preset = presetById.get(theme.id);
      expect(preset, `preset ${theme.id}`).toBeDefined();
      expect(preset?.textPrimary).toBe(theme.color.textPrimary);
      expect(preset?.textSecondary).toBe(theme.color.textSecondary);
      expect(preset?.textMuted).toBe(theme.color.textMuted);
    }
  });
});
