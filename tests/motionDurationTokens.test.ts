import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the motion duration tokens
 * (--atom-duration-instant/fast/normal/moderate/slow) were defined in the
 * SSOT but referenced by zero var() calls, while css/base/*.css hardcoded
 * the same values (0.15s x30, 0.1s, 150ms/250ms/100ms utilities). Changing
 * a duration token in the studio therefore changed nothing in the shipped
 * UI (SSOT violation, criteria 1-2). Values that exactly match a token
 * must go through var() so the token actually drives the transition;
 * non-matching values (160ms, 0.2s, spinner/skeleton periods, the
 * reduced-motion 0.01ms) are deliberate and stay untouched.
 */
describe('motion duration tokens drive css/base transitions', () => {
  const baseFiles = fs
    .readdirSync(path.join(REPO, 'css/base'))
    .filter((f) => f.endsWith('.css'))
    .sort();
  const baseCss = baseFiles.map((f) => read(`css/base/${f}`)).join('\n');

  it('has no hardcoded transition/animation duration that exactly matches a token', () => {
    // 100ms = instant, 150ms = fast, 250ms = normal (tokens/tokens.json).
    const hardcoded = baseCss.match(/\b(?:0\.1s|100ms|0\.15s|150ms|0\.25s|250ms)\b/g) ?? [];
    expect(
      hardcoded,
      'use var(--atom-duration-instant|fast|normal) instead of the literal value',
    ).toEqual([]);
  });

  it('references the instant/fast/normal duration tokens via var()', () => {
    for (const token of ['instant', 'fast', 'normal']) {
      expect(baseCss).toContain(`var(--atom-duration-${token})`);
    }
    // The fast token carries the bulk of the micro-interactions.
    const fastRefs = baseCss.match(/var\(--atom-duration-fast\)/g) ?? [];
    expect(fastRefs.length).toBeGreaterThanOrEqual(30);
  });

  it('ships the token references in the generated bundle too', () => {
    const bundled = read('css/atom-ui.css');
    expect(bundled).toContain('var(--atom-duration-fast)');
    expect(bundled).toContain('var(--atom-duration-instant)');
    expect(bundled).toContain('var(--atom-duration-normal)');
  });

  it('keeps non-token motion values untouched', () => {
    // Reduced-motion kill switch and loading periods are not UI transition
    // durations; easing keywords keep their curve (no --atom-ease-* swap).
    expect(baseCss).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
    expect(baseCss).toContain('animation: atom-spin 1s linear infinite');
    expect(baseCss).toContain('animation: atom-pulse 1.5s ease-in-out infinite');
  });
});
