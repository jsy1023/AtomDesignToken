import { describe, expect, it } from 'vitest';
import {
  COLOR_PRESETS,
  DARK_SURFACE_COLORS,
  DEFAULT_THEME_CONFIG,
} from '../lib/data/themeEditorDefaults';

// COLOR_PRESETS / DEFAULT_THEME_CONFIG are exported public API (src/index,
// src/themes) and themeEngine writes textSecondary/textMuted straight into
// --text-secondary/--text-muted. A preset whose secondary text sits at
// ~1.5:1 on its own background (emerald shipped #6ee7b7 on white) makes
// every secondary label unreadable the moment a consumer applies it.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const surfaces = [
  { id: 'default', colors: DEFAULT_THEME_CONFIG.color },
  ...COLOR_PRESETS.map((preset) => ({ id: preset.id, colors: preset.colors })),
  {
    id: 'dark-surface',
    colors: { ...DEFAULT_THEME_CONFIG.color, ...DARK_SURFACE_COLORS },
  },
];

describe('theme preset text contrast', () => {
  it.each(surfaces)('$id primary/secondary text meets WCAG AA on both backgrounds', ({ colors }) => {
    for (const bg of [colors.bgPrimary, colors.bgSecondary]) {
      expect(contrast(colors.textPrimary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colors.textSecondary, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(surfaces)('$id muted text stays legible (>= 3:1) on both backgrounds', ({ colors }) => {
    for (const bg of [colors.bgPrimary, colors.bgSecondary]) {
      expect(contrast(colors.textMuted, bg)).toBeGreaterThanOrEqual(3);
    }
  });
});
