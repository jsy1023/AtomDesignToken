import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AWESOME_DESIGN_MD_THEMES } from '../lib/data/awesomeThemes';

// Filled surfaces (primary/status buttons and badges) carry white or
// near-black text, picked per fill at compile time. A preset fill whose
// best foreground still misses WCAG AA renders an unreadable label the
// moment a designer swaps to that theme — violet-tech shipped
// purple-500 (white 4.23:1) while every other light core preset sits at
// the 600/700 step, and `theme --set` reported success with no warning.
// The hover fill inherits the primary's text color, so it must clear AA
// against that same foreground (linear.app hovered to a lighter fill at
// 2.87:1, mistral.ai hovered across the luminance threshold to 3.55:1).
const ON_FILL_LIGHT = '#ffffff';
const ON_FILL_DARK = '#0f172a';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function onFillText(fill: string): string {
  return contrast(fill, ON_FILL_DARK) > contrast(fill, ON_FILL_LIGHT)
    ? ON_FILL_DARK
    : ON_FILL_LIGHT;
}

const FILL_KEYS = ['primary', 'statusSuccess', 'statusDanger', 'statusWarning'] as const;

interface PresetTokens {
  [key: string]: { $value: string } | undefined;
}

function loadTokenPresets(): Array<{ id: string; color: Record<string, string> }> {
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

const isHex = (value: string | undefined): value is string =>
  !!value && /^#[0-9a-f]{6}$/i.test(value);

function expectFillsAA(id: string, color: Record<string, string>) {
  for (const key of FILL_KEYS) {
    const fill = color[key];
    if (!isHex(fill)) continue;
    expect(
      contrast(fill, onFillText(fill)),
      `${id} ${key} ${fill} on-fill text`,
    ).toBeGreaterThanOrEqual(4.5);
  }
  const primary = color.primary;
  const hover = color.primaryHover;
  if (isHex(primary) && isHex(hover)) {
    expect(
      contrast(hover, onFillText(primary)),
      `${id} primaryHover ${hover} with on-primary text`,
    ).toBeGreaterThanOrEqual(4.5);
  }
}

describe('theme preset fill contrast', () => {
  it.each(loadTokenPresets())(
    'tokens.json preset $id fills meet WCAG AA with their on-fill text',
    ({ id, color }) => expectFillsAA(id, color),
  );

  it.each(AWESOME_DESIGN_MD_THEMES)(
    'generated theme $id fills meet WCAG AA with their on-fill text',
    ({ id, color }) => expectFillsAA(id, color as unknown as Record<string, string>),
  );
});
