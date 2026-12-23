import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { auditTokenContrast, contrastRatio } from '../lib/services/tokenContrast';

const REPO = path.resolve(__dirname, '..');
const WHITE = '#ffffff';
const DARK = '#0f172a';

function loadTokens() {
  return JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
}

function paletteHex(css: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of css.matchAll(/(--atom-palette-[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    if (!map.has(m[1])) map.set(m[1], m[2]);
  }
  return map;
}

function resolveCssColor(value: string, palette: Map<string, string>): string | null {
  const v = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v;
  const m = v.match(/^var\((--atom-palette-[\w-]+)\)$/);
  return m ? palette.get(m[1]) ?? null : null;
}

describe('theme preset on-primary text', () => {
  it('every preset picks the readable on-primary endpoint for its primary fill', () => {
    const css = compileTokensToCss(loadTokens());
    const palette = paletteHex(css);
    const blocks = [...css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)];
    expect(blocks.length).toBeGreaterThan(0);
    for (const [, id, body] of blocks) {
      const primaryDecl = body.match(/--atom-color-primary:\s*([^;]+);/)?.[1];
      if (!primaryDecl) continue;
      const primary = resolveCssColor(primaryDecl, palette);
      expect(primary, `${id} primary resolves`).toBeTruthy();
      const onDecl = body.match(/--atom-text-on-primary:\s*([^;]+);/)?.[1];
      const onPrimary = onDecl ? resolveCssColor(onDecl, palette) : WHITE;
      expect(onPrimary, `${id} on-primary resolves`).toBeTruthy();
      const best = Math.max(contrastRatio(WHITE, primary!), contrastRatio(DARK, primary!));
      expect(
        contrastRatio(onPrimary!, primary!),
        `${id}: on-primary ${onPrimary} on primary ${primary} must be the readable endpoint`,
      ).toBeGreaterThanOrEqual(Math.min(4.5, best));
    }
  });

  it('every preset picks the readable endpoint for each status fill, not the primary one', () => {
    const css = compileTokensToCss(loadTokens());
    const palette = paletteHex(css);
    const blocks = [...css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)];
    const fills: Array<[string, string]> = [
      ['--atom-color-success', '--atom-text-on-success'],
      ['--atom-color-danger', '--atom-text-on-danger'],
      ['--atom-color-warning', '--atom-text-on-warning'],
    ];
    let checked = 0;
    for (const [, id, body] of blocks) {
      for (const [fillVar, onVar] of fills) {
        const fillDecl = body.match(new RegExp(`${fillVar}:\\s*([^;]+);`))?.[1];
        if (!fillDecl) continue;
        const fill = resolveCssColor(fillDecl, palette);
        expect(fill, `${id} ${fillVar} resolves`).toBeTruthy();
        const onDecl = body.match(new RegExp(`${onVar}:\\s*([^;]+);`))?.[1];
        const onFill = onDecl ? resolveCssColor(onDecl, palette) : WHITE;
        expect(onFill, `${id} ${onVar} resolves`).toBeTruthy();
        const best = Math.max(contrastRatio(WHITE, fill!), contrastRatio(DARK, fill!));
        expect(
          contrastRatio(onFill!, fill!),
          `${id}: ${onVar} ${onFill} on ${fillVar} ${fill} must be the readable endpoint`,
        ).toBeGreaterThanOrEqual(Math.min(4.5, best));
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('contrast audit reports each status fill with its own on-* foreground', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = 'dark-cyber';
    const pairs = auditTokenContrast(tokens);
    for (const [fg, bg] of [
      ['text.onSuccess', 'success'],
      ['text.onDanger', 'danger'],
      ['text.onWarning', 'warning'],
      ['text.onInfo', 'info'],
    ] as const) {
      const pair = pairs.find((p) => p.foreground === fg && p.background === bg)!;
      expect(pair, `${fg} on ${bg}`).toBeTruthy();
      const best = Math.max(contrastRatio(WHITE, pair.bg), contrastRatio(DARK, pair.bg));
      expect(pair.ratio).toBeGreaterThanOrEqual(Math.min(4.5, best) - 0.01);
    }
  });

  it('contrast audit follows the active preset instead of the base semantic colors', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = 'dark-cyber';
    const pairs = auditTokenContrast(tokens);
    const primary = pairs.find((p) => p.foreground === 'text.onPrimary' && p.background === 'primary')!;
    // dark-cyber primary is blue.400; white text on it is 2.54:1, so the
    // audit must report the dark on-primary the compiled CSS actually uses.
    expect(primary.bg.toLowerCase()).toBe('#60a5fa');
    expect(primary.fg.toLowerCase()).toBe(DARK);
    expect(primary.aa).toBe(true);
    const surface = pairs.find((p) => p.foreground === 'text.primary' && p.background === 'surface.primary')!;
    expect(surface.bg.toLowerCase()).toBe('#0f172a');
    expect(surface.aa).toBe(true);
  });
});
