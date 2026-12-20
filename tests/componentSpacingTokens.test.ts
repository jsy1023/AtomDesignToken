import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): spacing utilities were wired to
 * --atom-space-* tokens, but component rules in css/base still hardcoded
 * the same lengths (card padding 1.5rem, toast gap 0.5rem, logical
 * utilities .atom-u-ms-4 { margin-inline-start: 1rem } ...), so editing a
 * space token in the studio moved utility layouts but not the components
 * themselves (SSOT violation, criteria 1-2). Any padding/margin/gap/inset
 * length that exactly equals a space token must reference that token;
 * lengths with no token step (0.35rem, 1.125rem ...) stay as-is, and
 * var() fallbacks / calc() offsets are not declarations of the length.
 */
const SPACE_REM: Record<string, string> = {
  '0.25': '1', '0.375': '1-5', '0.5': '2', '0.625': '2-5', '0.75': '3',
  '0.875': '3-5', '1': '4', '1.25': '5', '1.5': '6', '2': '8',
  '2.5': '10', '3': '12', '4': '16',
};
const TYPO_REM: Record<string, string> = {
  '0.75': 'xs', '0.875': 'sm', '1': 'base', '1.125': 'lg', '1.25': 'xl',
  '1.5': '2xl', '1.875': '3xl', '2.25': '4xl',
};
const SPACING_PROP = /^(padding|margin|gap|row-gap|column-gap|inset|top|right|bottom|left)(-|$)/;

function violations(css: string, file: string): string[] {
  const out: string[] = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)) {
    const [, prop, rawValue] = m;
    const value = rawValue.trim();
    if (value.includes('var(') || value.includes('calc(')) continue;
    const table = prop === 'font-size' ? TYPO_REM : SPACING_PROP.test(prop) ? SPACE_REM : null;
    if (!table) continue;
    for (const part of value.split(/\s+/)) {
      const len = part.match(/^(-?\d*\.?\d+)rem$/);
      if (!len) continue;
      const step = table[String(Math.abs(parseFloat(len[1])))];
      if (step) out.push(`${file} ${prop}: ${value} -> ${step}`);
    }
  }
  return out;
}

describe('component spacing lengths are driven by --atom-space-* tokens', () => {
  const baseFiles = fs.readdirSync(path.join(REPO, 'css/base')).filter((f) => f.endsWith('.css')).sort();

  it('has no hardcoded rem equal to a space/typography token in css/base', () => {
    const bad = baseFiles.flatMap((f) => violations(read(`css/base/${f}`), f));
    expect(bad).toEqual([]);
  });

  it('wires card padding and logical utilities through tokens in the bundle too', () => {
    const bundle = read('css/atom-ui.css');
    expect(bundle).toContain('.atom-card{padding:var(--atom-space-6)');
    expect(bundle).toContain('.atom-u-ms-4 { margin-inline-start:var(--atom-space-4); }');
    expect(bundle).toContain('.atom-u-ps-6 { padding-inline-start:var(--atom-space-6); }');
  });

  it('keeps token values equal to the old hardcoded lengths (no visual change)', () => {
    const tokens = read('css/tokens.css');
    for (const [rem, step] of Object.entries(SPACE_REM)) {
      expect(tokens).toContain(`--atom-space-${step}: ${parseFloat(rem) * 16}px;`);
    }
  });
});
