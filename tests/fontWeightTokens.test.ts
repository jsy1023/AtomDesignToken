import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the font-weight tokens
 * (--atom-font-weight-regular/medium/semibold/bold = 400/500/600/700)
 * exist in the SSOT and are emitted to css/tokens.css, but css/base/*.css
 * and app/globals.css hardcoded the same numeric weights (500/600/700 and
 * the `bold` keyword), so changing a weight token in the studio changed
 * nothing in the shipped UI (SSOT violation, criteria 1-2). The regular
 * token additionally had no utility class at all (.atom-u-font-medium /
 * -semibold / -bold existed, -normal did not), leaving it with zero
 * consumers. Exact-value weights must go through var().
 */
describe('font-weight tokens drive css/base and site globals', () => {
  const baseFiles = fs
    .readdirSync(path.join(REPO, 'css/base'))
    .filter((f) => f.endsWith('.css'))
    .sort();
  const baseCss = baseFiles.map((f) => read(`css/base/${f}`)).join('\n');
  const globalsCss = read('app/globals.css');

  it('has no hardcoded font-weight that exactly matches a token in css/base', () => {
    const hardcoded = baseCss.match(/font-weight:\s*(?:400|500|600|700|bold|normal)\b/g) ?? [];
    expect(
      hardcoded,
      'use var(--atom-font-weight-regular|medium|semibold|bold) instead of the literal weight',
    ).toEqual([]);
  });

  it('has no hardcoded font-weight that exactly matches a token in app/globals.css', () => {
    const hardcoded = globalsCss.match(/font-weight:\s*(?:400|500|600|700|bold|normal)\b/g) ?? [];
    expect(
      hardcoded,
      'use var(--atom-font-weight-regular|medium|semibold|bold) instead of the literal weight',
    ).toEqual([]);
  });

  it('references the medium/semibold/bold weight tokens via var() in css/base', () => {
    for (const token of ['medium', 'semibold', 'bold']) {
      expect(baseCss).toContain(`var(--atom-font-weight-${token})`);
    }
  });

  it('exposes a regular-weight utility so --atom-font-weight-regular has a consumer', () => {
    expect(baseCss).toMatch(
      /\.atom-u-font-normal\s*\{\s*font-weight:\s*var\(--atom-font-weight-regular\);?\s*\}/,
    );
  });

  it('ships the wired weights in the bundled css/atom-ui.css', () => {
    const bundle = read('css/atom-ui.css');
    expect(bundle).toContain('.atom-u-font-normal');
    expect(bundle.match(/font-weight:\s*(?:500|600|700)\b/g) ?? []).toEqual([]);
  });
});
