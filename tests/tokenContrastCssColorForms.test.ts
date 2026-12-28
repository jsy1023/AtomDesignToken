import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  accessibleAccentText,
  auditTokenContrast,
  contrastRatio,
  mixHex,
  parseCssColor,
  pickOnPrimaryColor,
} from '../lib/services/tokenContrast';
import { generateThemeCSS } from '../lib/services/themeEngine';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';

// rgb()/hsl() are valid CSS colors the token value audit accepts and the
// compiler emits verbatim, but the contrast audit resolved only #-hex:
// a white rgb() primary dropped the on-primary pair entirely, so
// tokens --contrast / doctor reported AA while white button text sat on
// a white fill. The same hex-only guards in live theme emission and the
// Figma export skipped on-fill/accent derivation for these forms (and
// for short hex), and the Figma subtle tint appended an alpha suffix to
// #fff, producing the invalid 5-digit #fff1f.
function loadTokens(): any {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
  );
}

describe('contrast helpers with rgb()/hsl() colors', () => {
  it('parses rgb comma, space/slash, percentage and alpha forms', () => {
    expect(parseCssColor('rgb(255, 255, 255)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('rgb(255 0 0 / 50%)')).toEqual({ rgb: [255, 0, 0], alpha: 0.5 });
    expect(parseCssColor('rgba(0, 0, 0, 0)')).toEqual({ rgb: [0, 0, 0], alpha: 0 });
    expect(parseCssColor('rgb(100% 0% 0%)')?.rgb).toEqual([255, 0, 0]);
    expect(parseCssColor('rgb(999, 0, 0)')?.rgb).toEqual([255, 0, 0]);
  });

  it('parses hsl/hsla/hwb with angle units', () => {
    expect(parseCssColor('hsl(0 0% 100%)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('hsl(120, 100%, 25%)')?.rgb).toEqual([0, 128, 0]);
    expect(parseCssColor('hsla(240deg 100% 50% / 0.5)')).toEqual({ rgb: [0, 0, 255], alpha: 0.5 });
    expect(parseCssColor('hsl(0.5turn 100% 50%)')?.rgb).toEqual([0, 255, 255]);
    expect(parseCssColor('hwb(0 0% 0%)')?.rgb).toEqual([255, 0, 0]);
    expect(parseCssColor('transparent')).toEqual({ rgb: [0, 0, 0], alpha: 0 });
  });

  it('rejects malformed functional colors', () => {
    expect(parseCssColor('rgb(nope)')).toBeNull();
    expect(parseCssColor('rgb(1, 2)')).toBeNull();
    expect(parseCssColor('hsl(0 0 0)')).toBeNull();
    expect(parseCssColor('banana')).toBeNull();
  });

  it('computes ratios and picks on-fill text for rgb()/hsl() fills', () => {
    expect(contrastRatio('#ffffff', 'rgb(255 255 255)')).toBe(1);
    expect(contrastRatio('#ffffff', 'hsl(0 0% 100%)')).toBe(1);
    expect(contrastRatio('rgb(0 0 0 / 0)', '#ffffff')).toBe(1);
    expect(pickOnPrimaryColor('rgb(255 255 255)')).toBe('#0f172a');
    expect(pickOnPrimaryColor('hsl(240 100% 50%)')).toBe('#ffffff');
  });

  it('adjusts and mixes rgb() accents instead of passing them through', () => {
    const adjusted = accessibleAccentText('rgb(255 255 255)', ['#ffffff']);
    expect(contrastRatio(adjusted, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(mixHex('rgb(255 255 255)', '#000000', 0.5)).toBe('#808080');
  });

  it('audit keeps the on-primary pair for a white rgb() primary', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = 'rgb(255 255 255)';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair).toBeDefined();
    expect(pair.ratio).toBe(1);
    expect(pair.aa).toBe(false);
  });

  it('audit does not silently omit an unjudgeable color form', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = 'color-mix(in srgb, white 100%, black)';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair).toBeDefined();
    expect(pair.aa).toBe(false);
  });

  it('live theme derives on-primary and accent for rgb()/short-hex fills', () => {
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    Object.assign(theme.color, {
      primary: 'rgb(255 255 255)', bgPrimary: '#ffffff', bgSecondary: '#f9f9fb',
      statusSuccess: '#fff', statusDanger: 'hsl(0 0% 100%)',
    });
    const css = generateThemeCSS(theme);
    expect(css).toContain('--atom-text-on-primary: #0f172a');
    expect(css).toContain('--atom-text-on-success: #0f172a');
    expect(css).toContain('--atom-text-on-danger: #0f172a');
    expect(css).toMatch(/--atom-text-primary-accent: #[0-9a-f]{6}/);
  });

  // The token value audit accepts every CSS named color, but parseCssColor
  // knew only the 17 basic names: a preset primary of aliceblue skipped
  // on-fill derivation (white text on a near-white fill), and midnightblue
  // with white text was reported as a 1:1 AA failure it does not have.
  it('parses the full CSS named-color set the value audit accepts', () => {
    expect(parseCssColor('aliceblue')?.rgb).toEqual([240, 248, 255]);
    expect(parseCssColor('midnightblue')?.rgb).toEqual([25, 25, 112]);
    expect(parseCssColor('darkslategrey')?.rgb).toEqual([47, 79, 79]);
    expect(pickOnPrimaryColor('aliceblue')).toBe('#0f172a');
    expect(contrastRatio('#ffffff', 'midnightblue')).toBeGreaterThan(4.5);
  });

  it('audit and live theme judge named-color fills by their real color', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = 'midnightblue';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.aa).toBe(true);
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    Object.assign(theme.color, { primary: 'aliceblue' });
    expect(generateThemeCSS(theme)).toContain('--atom-text-on-primary: #0f172a');
  });

  it('figma export derives on-fill for rgb() and a valid subtle for #fff', () => {
    const tokens = loadTokens();
    const preset = tokens.theme.presets[tokens.theme.activeThemeId];
    preset.tokens.primary.$value = 'rgb(255 255 255)';
    preset.tokens.statusSuccess.$value = '#fff';
    const out = exportFigmaVariables(tokens);
    expect(out.tokens['--atom-text-on-primary'].$value).toBe('#0f172a');
    const subtle = String(out.tokens['--atom-color-success-subtle'].$value);
    expect(subtle).toMatch(/^#[0-9a-f]{6}$/i);
    expect(out.tokens['--atom-text-on-success'].$value).toBe('#0f172a');
  });
  // lab/lch/oklab/oklch/color()/color-mix() are also accepted by the
  // value audit and emitted verbatim, but parseCssColor returned null:
  // a dark oklch primary with white text reported a false 1:1 AA
  // failure, and a white oklch fill kept white on-fill text in the
  // compiled CSS. Context-dependent forms stay unjudgeable (null).
  it('parses lab/lch/oklab/oklch/color()/color-mix() by their real color', () => {
    expect(parseCssColor('oklch(1 0 0)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('oklch(0.627955 0.257683 29.2339)')?.rgb).toEqual([255, 0, 0]);
    expect(parseCssColor('oklab(100% 0 0)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('lab(100% 0 0)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('lab(0% 0 0)')?.rgb).toEqual([0, 0, 0]);
    expect(parseCssColor('lch(100% 0 0)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('color(srgb 1 0 0)')?.rgb).toEqual([255, 0, 0]);
    expect(parseCssColor('color(display-p3 1 0 0)')?.rgb).toEqual([255, 0, 0]);
    expect(parseCssColor('color-mix(in srgb, white 100%, black)')?.rgb).toEqual([255, 255, 255]);
    expect(parseCssColor('color-mix(in srgb, red, blue)')?.rgb).toEqual([128, 0, 128]);
    expect(parseCssColor('oklch(0.5 0.1 260 / 50%)')?.alpha).toBe(0.5);
    expect(parseCssColor('lab(50, 0, 0)')).toBeNull();
    expect(parseCssColor('oklch(banana)')).toBeNull();
    expect(parseCssColor('light-dark(#ffffff, #000000)')).toBeNull();
    expect(parseCssColor('color-mix(in hsl, red, blue)')).toBeNull();
  });

  it('audit and live theme judge oklch fills by their real color', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = 'oklch(0.45 0.15 260)';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.ratio).toBeGreaterThan(4.5);
    expect(pair.aa).toBe(true);
    expect(pickOnPrimaryColor('oklch(1 0 0)')).toBe('#0f172a');
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    Object.assign(theme.color, { primary: 'oklch(1 0 0)' });
    expect(generateThemeCSS(theme)).toContain('--atom-text-on-primary: #0f172a');
  });

});
