import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the typography size tokens
 * (--atom-typography-xs/sm/base/xl = 12/14/16/20px) exist in the SSOT and
 * are emitted to css/tokens.css, and part of css/base already consumes them
 * via var(), but other rules in css/base/*.css and the .atom-u-text-*
 * utilities in app/globals.css hardcoded the exact same sizes as rem
 * literals (0.75/0.875/1/1.25rem), so editing a type size in the studio
 * resized only some components (SSOT violation, criteria 1-2). Sizes with
 * no token (11/13/15/17/26/28px) stay literal. Exact-value sizes must go
 * through var().
 */
describe('typography size tokens drive css/base and site globals', () => {
  const baseFiles = fs
    .readdirSync(path.join(REPO, 'css/base'))
    .filter((f) => f.endsWith('.css'))
    .sort();
  const baseCss = baseFiles.map((f) => read(`css/base/${f}`)).join('\n');
  const globalsCss = read('app/globals.css');
  const literal = /font-size:\s*(?:0\.75|0\.875|1|1\.25)rem\b/g;

  it('has no hardcoded font-size that exactly matches a token in css/base', () => {
    expect(
      baseCss.match(literal) ?? [],
      'use var(--atom-typography-xs|sm|base|xl) instead of the literal rem size',
    ).toEqual([]);
  });

  it('has no hardcoded font-size that exactly matches a token in app/globals.css', () => {
    expect(
      globalsCss.match(literal) ?? [],
      'use var(--atom-typography-xs|sm|base|xl) instead of the literal rem size',
    ).toEqual([]);
  });

  it('references the xs/sm/base/xl size tokens via var() in css/base', () => {
    for (const token of ['xs', 'sm', 'base', 'xl']) {
      expect(baseCss).toContain(`var(--atom-typography-${token})`);
    }
  });

  it('ships the wired sizes in the bundled css/atom-ui.css', () => {
    const bundle = read('css/atom-ui.css');
    expect(bundle.match(literal) ?? []).toEqual([]);
  });
});
