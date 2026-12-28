import type { PaletteVariable } from '../data/studioData';
import type { StudioTheme, ThemePaletteBindings } from '../data/themeData';
import { getContrastRatio, hexToRgb, hslToHex, rgbToHsl } from './paletteGenerator';
import { onPrimaryColor } from './onPrimary';
import { findDuplicateJsonKeys, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

/**
 * Sprint 4 theme builder core: one brand seed color + mood + mode smartly
 * derives all 16 semantic slots, bound to the nearest existing palette
 * tokens (SSOT stays token-based), with AA contrast repair for text-bearing
 * slots. Pure functions so the generation/contrast/import rules are unit
 * tested without rendering the studio.
 */

export const THEME_SLOT_KEYS = [
  'primary',
  'primaryHover',
  'primaryLight',
  'secondary',
  'secondaryHover',
  'secondaryLight',
  'bgPrimary',
  'bgSecondary',
  'textPrimary',
  'textSecondary',
  'textMuted',
  'borderSubtle',
  'borderStrong',
  'statusSuccess',
  'statusDanger',
  'statusWarning',
] as const;

export type ThemeSlotKey = (typeof THEME_SLOT_KEYS)[number];
export type ThemeMood = 'minimal' | 'bold' | 'soft' | 'high-contrast';
export type ThemeMode = 'light' | 'dark';

export const THEME_MOODS: ThemeMood[] = ['minimal', 'bold', 'soft', 'high-contrast'];

/** Advanced-mode collapsible groups, in display order. */
export const THEME_SLOT_GROUPS: { id: string; slots: ThemeSlotKey[] }[] = [
  { id: 'brand', slots: ['primary', 'primaryHover', 'primaryLight', 'secondary', 'secondaryHover', 'secondaryLight'] },
  { id: 'surface', slots: ['bgPrimary', 'bgSecondary', 'textPrimary', 'textSecondary', 'textMuted', 'borderSubtle', 'borderStrong'] },
  { id: 'status', slots: ['statusSuccess', 'statusDanger', 'statusWarning'] },
];

export interface GeneratedThemeSlots {
  bindings: Record<ThemeSlotKey, string>;
  colors: Record<ThemeSlotKey, string>;
}

const MOOD_PARAMS: Record<
  ThemeMood,
  { satMul: number; surfaceTint: number; radius: string }
> = {
  minimal: { satMul: 0.72, surfaceTint: 6, radius: '6px' },
  bold: { satMul: 1.15, surfaceTint: 14, radius: '4px' },
  soft: { satMul: 0.85, surfaceTint: 32, radius: '16px' },
  'high-contrast': { satMul: 1.0, surfaceTint: 0, radius: '4px' },
};

export function moodRadius(mood: ThemeMood): string {
  return MOOD_PARAMS[mood].radius;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

/** Target (pre-binding) colors for every slot from one seed color. */
export function themeSlotTargets(
  seedHex: string,
  mood: ThemeMood,
  mode: ThemeMode
): Record<ThemeSlotKey, string> {
  const rgb = hexToRgb(seedHex) || { r: 37, g: 99, b: 235 };
  const { h, s, l: seedL } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const params = MOOD_PARAMS[mood];
  const sat = clamp(Math.round(s * params.satMul), 38, 92);
  const tint = params.surfaceTint;
  const hc = mood === 'high-contrast';

  if (mode === 'light') {
    return {
      primary: hslToHex(h, sat, clamp(seedL, mood === 'bold' ? 40 : 44, 56)),
      primaryHover: hslToHex(h, sat, clamp(seedL - 8, 34, 48)),
      primaryLight: hslToHex(h, clamp(sat, 30, 80), 94),
      secondary: hslToHex(h, clamp(tint + 4, 4, 36), 90),
      secondaryHover: hslToHex(h, clamp(tint + 6, 6, 40), 84),
      secondaryLight: hslToHex(h, clamp(tint, 2, 32), 96),
      bgPrimary: hslToHex(h, tint, hc ? 100 : 99),
      bgSecondary: hslToHex(h, tint, 96),
      textPrimary: hslToHex(h, hc ? 0 : 18, hc ? 4 : 12),
      textSecondary: hslToHex(h, hc ? 0 : 14, hc ? 18 : 30),
      textMuted: hslToHex(h, hc ? 0 : 10, hc ? 30 : 42),
      borderSubtle: hslToHex(h, clamp(tint + 4, 4, 30), hc ? 68 : 84),
      borderStrong: hslToHex(h, clamp(tint + 6, 6, 34), hc ? 42 : 58),
      statusSuccess: hslToHex(160, 72, 30),
      statusDanger: hslToHex(350, 78, 44),
      statusWarning: hslToHex(32, 86, 36),
    };
  }
  return {
    primary: hslToHex(h, clamp(sat, 45, 92), clamp(seedL + 14, 62, 74)),
    primaryHover: hslToHex(h, clamp(sat, 45, 92), clamp(seedL + 21, 68, 80)),
    primaryLight: hslToHex(h, clamp(sat, 35, 80), 18),
    secondary: hslToHex(h, clamp(tint + 6, 6, 36), 24),
    secondaryHover: hslToHex(h, clamp(tint + 8, 8, 40), 31),
    secondaryLight: hslToHex(h, clamp(tint + 4, 4, 32), 16),
    bgPrimary: hslToHex(h, tint, hc ? 3 : 7),
    bgSecondary: hslToHex(h, tint, hc ? 8 : 11),
    textPrimary: hslToHex(h, hc ? 0 : 16, 96),
    textSecondary: hslToHex(h, hc ? 0 : 12, hc ? 84 : 78),
    textMuted: hslToHex(h, hc ? 0 : 10, hc ? 74 : 66),
    borderSubtle: hslToHex(h, clamp(tint + 6, 6, 34), hc ? 34 : 24),
    borderStrong: hslToHex(h, clamp(tint + 8, 8, 38), hc ? 58 : 42),
    statusSuccess: hslToHex(160, 62, 58),
    statusDanger: hslToHex(350, 82, 68),
    statusWarning: hslToHex(38, 92, 60),
  };
}

function colorDistance(a: string, b: string): number {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  if (!ra || !rb) return Number.MAX_SAFE_INTEGER;
  // HSL distance keeps the seed hue family: plain RGB distance lets a
  // desaturated target bind to a gray token instead of its own family.
  const ha = rgbToHsl(ra.r, ra.g, ra.b);
  const hb = rgbToHsl(rb.r, rb.g, rb.b);
  const hueDiff = Math.min(Math.abs(ha.h - hb.h), 360 - Math.abs(ha.h - hb.h));
  const hueWeight = ha.s / 100;
  return (
    (hueDiff * hueWeight) ** 2 +
    0.4 * (ha.s - hb.s) ** 2 +
    1.4 * (ha.l - hb.l) ** 2
  );
}

export function colorPaletteTokens(palette: PaletteVariable[]): PaletteVariable[] {
  return palette.filter(
    (p) => (p.category === 'color' || p.category === 'status') && isHex(p.value)
  );
}

/**
 * Nearest palette token to a target color. When `minContrastAgainst` is
 * given, only tokens meeting that ratio against the background qualify
 * (AA repair); falls back to the plain nearest token if none qualify.
 */
export function nearestPaletteToken(
  targetHex: string,
  palette: PaletteVariable[],
  minContrastAgainst?: { background: string; ratio: number }
): PaletteVariable | undefined {
  const tokens = colorPaletteTokens(palette);
  if (tokens.length === 0) return undefined;
  const sorted = [...tokens].sort(
    (a, b) => colorDistance(targetHex, a.value) - colorDistance(targetHex, b.value)
  );
  if (minContrastAgainst) {
    const passing = sorted.find(
      (token) =>
        getContrastRatio(token.value, minContrastAgainst.background) >=
        minContrastAgainst.ratio
    );
    if (passing) return passing;
  }
  return sorted[0];
}

/** Slots whose color carries text on bgPrimary and must meet AA 4.5:1. */
const AA_ON_BG_SLOTS: ThemeSlotKey[] = [
  'primary',
  'primaryHover',
  'textPrimary',
  'textSecondary',
  'textMuted',
  'statusSuccess',
  'statusDanger',
  'statusWarning',
];

/**
 * Generate all 16 slots from a seed color, bound to existing palette
 * tokens. bgPrimary binds first; text-bearing slots then bind to the
 * nearest token that still meets WCAG AA against that background, so a
 * bright seed can never produce unreadable text.
 */
export function generateThemeSlots(
  seedHex: string,
  mood: ThemeMood,
  mode: ThemeMode,
  palette: PaletteVariable[]
): GeneratedThemeSlots {
  const targets = themeSlotTargets(seedHex, mood, mode);
  const bindings = {} as Record<ThemeSlotKey, string>;
  const colors = {} as Record<ThemeSlotKey, string>;

  const bind = (slot: ThemeSlotKey, constraint?: { background: string; ratio: number }) => {
    const token = nearestPaletteToken(targets[slot], palette, constraint);
    bindings[slot] = token?.id ?? '';
    colors[slot] = token?.value ?? targets[slot];
  };

  bind('bgPrimary');
  // textPrimary next: surface slots repair against it below.
  bind('textPrimary', { background: colors.bgPrimary, ratio: 4.5 });
  for (const slot of THEME_SLOT_KEYS) {
    if (slot === 'bgPrimary' || slot === 'textPrimary') continue;
    if (AA_ON_BG_SLOTS.includes(slot)) {
      bind(slot, { background: colors.bgPrimary, ratio: 4.5 });
    } else if (slot === 'primaryLight') {
      // Primary-colored text sits on the light tint.
      bind(slot, { background: colors.primary, ratio: 4.5 });
    } else if (slot === 'secondary' || slot === 'secondaryHover' || slot === 'secondaryLight' || slot === 'bgSecondary') {
      bind(slot, { background: colors.textPrimary, ratio: 4.5 });
    } else if (slot === 'borderStrong') {
      bind(slot, { background: colors.bgPrimary, ratio: 3 });
    } else if (slot === 'borderSubtle') {
      bind(slot, { background: colors.bgPrimary, ratio: 1.5 });
    } else {
      bind(slot);
    }
  }
  return { bindings, colors };
}

export interface SlotContrast {
  slot: ThemeSlotKey;
  ratio: number;
  threshold: number;
  pass: boolean;
}

/**
 * Per-slot contrast verdict for the advanced-mode badges. Text-bearing
 * pairs use AA 4.5:1; essential boundaries (borderStrong) use the 3:1
 * non-text criterion; the decorative subtle divider uses 1.5:1 so it is
 * visible without pretending to be a text pair.
 */
export function slotContrasts(
  colors: Record<ThemeSlotKey, string>
): SlotContrast[] {
  const pair = (
    slot: ThemeSlotKey,
    foreground: string,
    background: string,
    threshold: number
  ): SlotContrast => {
    const ratio = getContrastRatio(foreground, background);
    return { slot, ratio, threshold, pass: ratio >= threshold };
  };
  return [
    pair('primary', colors.primary, colors.bgPrimary, 4.5),
    pair('primaryHover', colors.primaryHover, colors.bgPrimary, 4.5),
    pair('primaryLight', colors.primary, colors.primaryLight, 4.5),
    pair('secondary', colors.textPrimary, colors.secondary, 4.5),
    pair('secondaryHover', colors.textPrimary, colors.secondaryHover, 4.5),
    pair('secondaryLight', colors.textPrimary, colors.secondaryLight, 4.5),
    pair('bgPrimary', colors.textPrimary, colors.bgPrimary, 4.5),
    pair('bgSecondary', colors.textPrimary, colors.bgSecondary, 4.5),
    pair('textPrimary', colors.textPrimary, colors.bgPrimary, 4.5),
    pair('textSecondary', colors.textSecondary, colors.bgPrimary, 4.5),
    pair('textMuted', colors.textMuted, colors.bgPrimary, 4.5),
    pair('borderSubtle', colors.borderSubtle, colors.bgPrimary, 1.5),
    pair('borderStrong', colors.borderStrong, colors.bgPrimary, 3),
    pair('statusSuccess', colors.statusSuccess, colors.bgPrimary, 4.5),
    pair('statusDanger', colors.statusDanger, colors.bgPrimary, 4.5),
    pair('statusWarning', colors.statusWarning, colors.bgPrimary, 4.5),
  ];
}

/** Opposite-mode pair theme from the same seed, preserving identity fields. */
export function oppositeModeTheme(
  theme: StudioTheme,
  palette: PaletteVariable[],
  mood: ThemeMood = 'minimal'
): StudioTheme {
  const mode: ThemeMode = theme.mode === 'dark' ? 'light' : 'dark';
  const { bindings, colors } = generateThemeSlots(theme.brandColor, mood, mode, palette);
  const suffix = mode === 'dark' ? '-dark' : '-light';
  const baseId = theme.id.replace(/-(dark|light)$/, '');
  return {
    ...theme,
    id: `${baseId}${suffix}`,
    name: `${theme.name} (${mode === 'dark' ? 'Dark' : 'Light'})`,
    mode,
    category: 'custom',
    isCustom: true,
    paletteBindings: bindings,
    colors,
  };
}

export function exportThemeJson(theme: StudioTheme): string {
  return `${JSON.stringify({ kind: 'atomsystem-theme', version: 1, theme }, null, 2)}\n`;
}

function slugifyId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Parse a single-theme JSON export. Validates shape instead of trusting
 * the file: unknown slots are dropped, non-hex colors and non-token
 * bindings are rejected, and the id is made unique against existing
 * themes so an import can never overwrite one.
 */
export function parseThemeJson(
  text: string,
  existingIds: string[]
): { theme: StudioTheme } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripUtf8Bom(text));
  } catch {
    return { error: 'invalid-json' };
  }
  // A duplicated slot would import only the last color silently.
  if (findDuplicateJsonKeys(text).length > 0) {
    return { error: 'duplicate-json-key' };
  }
  const raw =
    parsed && typeof parsed === 'object' && 'theme' in parsed
      ? (parsed as { theme: unknown }).theme
      : parsed;
  if (!raw || typeof raw !== 'object') return { error: 'invalid-theme' };
  const candidate = raw as Record<string, unknown>;

  const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
  const mode = candidate.mode === 'dark' ? 'dark' : candidate.mode === 'light' ? 'light' : null;
  if (!name || !mode) return { error: 'invalid-theme' };

  const rawColors =
    candidate.colors && typeof candidate.colors === 'object'
      ? (candidate.colors as Record<string, unknown>)
      : {};
  const colors = {} as Record<ThemeSlotKey, string>;
  for (const slot of THEME_SLOT_KEYS) {
    const value = rawColors[slot];
    if (typeof value !== 'string' || !isHex(value)) {
      return { error: `invalid-color:${slot}` };
    }
    colors[slot] = value.toLowerCase();
  }

  const rawBindings =
    candidate.paletteBindings && typeof candidate.paletteBindings === 'object'
      ? (candidate.paletteBindings as Record<string, unknown>)
      : {};
  const bindings: Partial<ThemePaletteBindings> = {};
  for (const slot of THEME_SLOT_KEYS) {
    const value = rawBindings[slot];
    if (typeof value === 'string' && /^--atom-[a-z0-9-]+$/.test(value)) {
      bindings[slot] = value;
    }
  }

  const baseId =
    slugifyId(typeof candidate.id === 'string' ? candidate.id : '') ||
    slugifyId(name) ||
    'imported-theme';
  let id = baseId;
  let counter = 2;
  while (existingIds.includes(id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }

  const radius =
    typeof candidate.borderRadius === 'string' &&
    /^\d+(\.\d+)?(px|rem)$/.test(candidate.borderRadius)
      ? candidate.borderRadius
      : '8px';
  // The imported theme is applied immediately through generateThemeCSS,
  // which interpolates fontFamily into a global stylesheet: only a
  // plain family list (quoted or bare names, comma-separated) may pass,
  // never declaration/rule punctuation that could inject CSS.
  const fontFamily =
    typeof candidate.fontFamily === 'string' &&
    candidate.fontFamily.length <= 200 &&
    /^\s*(?:'[\w \-]+'|"[\w \-]+"|[\w\-]+(?: [\w\-]+)*)(?:\s*,\s*(?:'[\w \-]+'|"[\w \-]+"|[\w\-]+(?: [\w\-]+)*))*\s*$/.test(
      candidate.fontFamily
    )
      ? candidate.fontFamily.trim()
      : undefined;
  const componentTypes: Record<string, string> = {};
  if (candidate.componentTypes && typeof candidate.componentTypes === 'object') {
    for (const [key, value] of Object.entries(
      candidate.componentTypes as Record<string, unknown>
    )) {
      if (/^[a-z0-9-]+$/.test(key) && typeof value === 'string' && /^[a-z0-9-]+$/.test(value)) {
        componentTypes[key] = value;
      }
    }
  }

  return {
    theme: {
      id,
      name,
      description:
        typeof candidate.description === 'string'
          ? candidate.description.slice(0, 300)
          : '',
      mode,
      category: 'custom',
      brandColor: isHex(String(candidate.brandColor || ''))
        ? String(candidate.brandColor).toLowerCase()
        : colors.primary,
      borderRadius: radius,
      ...(fontFamily ? { fontFamily } : {}),
      ...(Object.keys(componentTypes).length > 0 ? { componentTypes } : {}),
      isCustom: true,
      paletteBindings: bindings,
      colors,
    },
  };
}

/** Text color that stays readable on a filled slot (primary/status). */
export function onFillColor(fillHex: string): string {
  return onPrimaryColor(fillHex);
}
