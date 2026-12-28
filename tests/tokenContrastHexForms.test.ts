import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  accessibleAccentText,
  auditTokenContrast,
  contrastRatio,
  mixHex,
  pickOnPrimaryColor,
} from '../lib/services/tokenContrast';

// Short (#fff) and alpha (#ffffff00) hex are valid CSS colors the token
// compiler accepts and emits verbatim, but the contrast helpers only
// parsed 6-digit hex. An unparsed color counted as black luminance, so
// white on-primary text on a #fff primary reported 21:1 AA, the preset
// compiler picked white text for a white fill, and accent adjustment
// left a white accent untouched on a white surface.
function loadTokens(): any {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
  );
}

describe('contrast helpers with short and alpha hex', () => {
  it('computes ratios for 3-digit hex instead of treating it as black', () => {
    expect(contrastRatio('#fff', '#ffffff')).toBe(1);
    expect(contrastRatio('#000', '#fff')).toBe(21);
  });

  it('composites alpha hex over the paired color', () => {
    expect(contrastRatio('#ffffff00', '#ffffff')).toBe(1);
    expect(contrastRatio('#00000000', '#ffffff')).toBe(1);
    expect(contrastRatio('#ffffff', '#00000000')).toBe(1);
    expect(contrastRatio('#000c', '#ffffff')).toBeGreaterThan(4.5);
  });

  it('never reports AA for an unparseable color', () => {
    expect(contrastRatio('#zzzzzz', '#ffffff')).toBe(1);
  });

  it('picks dark on-primary text for a short-hex light fill', () => {
    expect(pickOnPrimaryColor('#fff')).toBe('#0f172a');
    expect(pickOnPrimaryColor('#000')).toBe('#ffffff');
  });

  it('adjusts a short-hex accent that vanishes on the surface', () => {
    const adjusted = accessibleAccentText('#fff', ['#ffffff']);
    expect(adjusted).not.toBe('#fff');
    expect(contrastRatio(adjusted, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('mixes short hex instead of returning it unchanged', () => {
    expect(mixHex('#fff', '#000', 0.5)).toBe('#808080');
  });

  it('audit flags white text on a #fff primary without a preset', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = '#fff';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.ratio).toBe(1);
    expect(pair.aa).toBe(false);
  });

  it('audit flags white text on a transparent primary without a preset', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = '#ffffff00';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.ratio).toBe(1);
    expect(pair.aa).toBe(false);
  });

  it('audit follows the dark on-primary the compiler picks for a #fff preset', () => {
    const tokens = loadTokens();
    const preset = tokens.theme.presets[tokens.theme.activeThemeId];
    preset.tokens.primary.$value = '#fff';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.fg.toLowerCase()).toBe('#0f172a');
    expect(pair.aa).toBe(true);
  });
});
