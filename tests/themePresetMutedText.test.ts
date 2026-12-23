import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { auditTokenContrast, contrastRatio } from '../lib/services/tokenContrast';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
import { generateThemeCSS } from '../lib/services/themeEngine';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';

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

function decl(body: string, name: string, palette: Map<string, string>): string | null {
  const raw = body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();
  if (!raw) return null;
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  const m = raw.match(/^var\((--atom-palette-[\w-]+)\)$/);
  return m ? palette.get(m[1]) ?? null : null;
}

// text-muted renders normal-size copy (xs helper text, sm empty/loading
// states), so it needs WCAG AA like primary/secondary. 76 of 82 shipped
// presets put it below 4.5:1 on their own background (dark-cyber
// gray-500 on gray-900 = 3.75:1): `theme --set` reported success and
// only a later `doctor` failed. Preset compile / live theme / Figma
// export must emit an AA-adjusted muted (and secondary/primary) color,
// mirroring the accent-text adjustment, and the contrast audit must
// judge the adjusted color that actually renders.
describe('theme preset text contrast', () => {
  it('every preset emits primary/secondary/muted text readable on its backgrounds', () => {
    const css = compileTokensToCss(loadTokens());
    const palette = paletteHex(css);
    const blocks = [...css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)];
    expect(blocks.length).toBeGreaterThan(0);
    for (const [, id, body] of blocks) {
      const bgs = ['--atom-bg-primary', '--atom-bg-secondary']
        .map((name) => decl(body, name, palette))
        .filter(Boolean) as string[];
      if (!bgs.length) continue;
      for (const name of ['--atom-text-primary', '--atom-text-secondary', '--atom-text-muted']) {
        const fg = decl(body, name, palette);
        expect(fg, `${id} ${name} emitted`).toBeTruthy();
        for (const bg of bgs) {
          expect(
            contrastRatio(fg!, bg),
            `${id}: ${name} ${fg} on ${bg} must meet AA`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('contrast audit passes muted text for an applied dark preset', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = 'dark-cyber';
    const muted = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.muted' && p.background === 'surface.primary',
    );
    expect(muted, 'audit includes text.muted').toBeTruthy();
    expect(muted!.aa).toBe(true);
  });

  it('live theme CSS adjusts muted text against the theme backgrounds', () => {
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    theme.color.bgPrimary = '#0f172a';
    theme.color.bgSecondary = '#1e293b';
    theme.color.textMuted = '#64748b';
    const css = generateThemeCSS(theme);
    const muted = css.match(/--atom-text-muted:\s*(#[0-9a-fA-F]{6})\s*;/)?.[1];
    expect(muted).toBeTruthy();
    expect(contrastRatio(muted!, '#0f172a')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted!, '#1e293b')).toBeGreaterThanOrEqual(4.5);
  });

  it('figma variable export carries the adjusted muted text', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = 'dark-cyber';
    const result = exportFigmaVariables(tokens);
    const muted = result.tokens['--atom-text-muted'].$value as string;
    const bg = result.tokens['--atom-bg-primary'].$value as string;
    expect(contrastRatio(muted, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
