import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { auditTokenContrast, contrastRatio } from '../lib/services/tokenContrast';

const REPO = path.resolve(__dirname, '..');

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

function decl(body: string, name: string, palette: Map<string, string>): string | null {
  const raw = body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];
  return raw ? resolveCssColor(raw, palette) : null;
}

// Ghost/outline/soft/link buttons, subtle badges, field errors and the
// stepper's current dot render the accent color itself as text. Brand
// presets whose primary/status colors are light (wise lime, binance
// yellow, hashicorp white) made that text invisible on the preset's own
// backgrounds, while tokens --contrast only audited text-on-fill pairs.
describe('theme preset accent text', () => {
  it('every preset emits accent text colors readable on its backgrounds', () => {
    const css = compileTokensToCss(loadTokens());
    const palette = paletteHex(css);
    const blocks = [...css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)];
    expect(blocks.length).toBeGreaterThan(0);
    const accents = [
      '--atom-text-primary-accent',
      '--atom-text-success-accent',
      '--atom-text-danger-accent',
      '--atom-text-warning-accent',
    ];
    for (const [, id, body] of blocks) {
      const bgs = ['--atom-bg-primary', '--atom-bg-secondary']
        .map((name) => decl(body, name, palette))
        .filter(Boolean) as string[];
      if (!bgs.length) continue;
      for (const name of accents) {
        const accent = decl(body, name, palette);
        expect(accent, `${id} ${name} emitted`).toBeTruthy();
        for (const bg of bgs) {
          expect(
            contrastRatio(accent!, bg),
            `${id}: ${name} ${accent} on ${bg} must meet AA`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('accent-as-text surfaces use the accent text variables, not the fill', () => {
    const buttons = fs.readFileSync(path.join(REPO, 'css/base/buttons.css'), 'utf-8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    for (const name of ['primary', 'success', 'danger', 'warning', 'info']) {
      expect(buttons).toContain(`color: var(--atom-text-${name}-accent`);
    }
    expect(surfaces).toContain('.atom-stepper-current .atom-stepper-dot { border-color: var(--atom-color-primary); color: var(--atom-text-primary-accent,');
    expect(surfaces).toContain('color: var(--atom-text-danger-accent,');
  });

  it('contrast audit reports accent text against the active preset background', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = 'wise';
    const pairs = auditTokenContrast(tokens);
    const accent = pairs.find((p) => p.foreground === 'text.primaryAccent');
    expect(accent, 'audit includes text.primaryAccent').toBeTruthy();
    expect(accent!.aa).toBe(true);
  });
});
