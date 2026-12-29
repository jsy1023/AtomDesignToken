import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  generateColorPalette50to900,
  hexToRgb,
  parsePaletteBaseHex,
} from '../lib/services/paletteGenerator';
import { normalizeHex, previewFamilyScale } from '../lib/services/paletteWorkbench';

const REPO = path.resolve(__dirname, '..');

describe('palette generator base color validation', () => {
  it('rejects non-hex digits instead of producing NaN steps', () => {
    expect(hexToRgb('#zzzzzz')).toBeNull();
    expect(parsePaletteBaseHex('#zzzzzz')).toBeNull();
    expect(() => generateColorPalette50to900('#zzzzzz', 'brand')).toThrow(/invalid base color/i);
  });

  it('accepts an opaque 8-digit hex pasted from Figma as its RGB color', () => {
    expect(parsePaletteBaseHex('#ff6f0fff')).toBe('#ff6f0f');
    const result = generateColorPalette50to900('#ff6f0fff', 'brand');
    expect(result.baseHex).toBe('#ff6f0f');
    expect(result.steps.find((s) => s.isBaseAnchor)?.value).toBe('#ff6f0f');
    // Orange family, not the old silent blue fallback (#074aa9 at 500).
    expect(result.steps.every((s) => /^#[0-9a-f]{6}$/.test(s.value))).toBe(true);
    expect(result.steps[5].value).not.toBe('#074aa9');
  });

  it('rejects a translucent base instead of silently dropping its alpha', () => {
    expect(parsePaletteBaseHex('#ff6f0f80')).toBeNull();
    expect(() => generateColorPalette50to900('#ff6f0f80', 'brand')).toThrow(/invalid base color/i);
  });

  it('normalizes shorthand and bare hex to #rrggbb', () => {
    expect(parsePaletteBaseHex('#F60')).toBe('#ff6600');
    expect(parsePaletteBaseHex('ff6f0f')).toBe('#ff6f0f');
    expect(generateColorPalette50to900('#f60', 'brand').baseHex).toBe('#ff6600');
    expect(normalizeHex('#ff6f0fff')).toBe('#ff6f0f');
    expect(normalizeHex('#ff6f0f80')).toBeNull();
  });

  it('previewFamilyScale surfaces the same rejection', () => {
    expect(() => previewFamilyScale('brand', '#zzzzzz')).toThrow(/invalid base color/i);
  });

  it('modal blocks apply and shows an error for an invalid base', () => {
    const modal = fs.readFileSync(
      path.join(REPO, 'components/studio/PaletteScaleGeneratorModal.tsx'),
      'utf8'
    );
    expect(modal).toContain('parsePaletteBaseHex');
    expect(modal).toContain('disabled={!isBaseValid}');
  });
});
