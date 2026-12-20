import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the easing tokens
 * (--atom-ease-standard/enter/exit/bounce) and the moderate/slow duration
 * tokens were defined in the SSOT but referenced by zero var() calls, while
 * css/base/*.css hardcoded the ease/ease-out keywords and the sheet panel
 * had no entry animation at all (even though duration-moderate's own
 * description is "large-area movement (bottom sheet, fullscreen overlay)").
 * Changing an easing token in the studio therefore changed nothing in the
 * shipped UI (SSOT violation, criteria 2-3). Generic transitions use
 * ease-standard, entering surfaces use ease-enter, and the sheet slides in
 * with duration-moderate. Looping loading animations (pulse/progress/spin)
 * keep their ease-in-out/linear curves; they are periods, not UI easing.
 */
describe('motion easing tokens drive css/base transitions', () => {
  const baseFiles = fs
    .readdirSync(path.join(REPO, 'css/base'))
    .filter((f) => f.endsWith('.css'))
    .sort();
  const baseCss = baseFiles.map((f) => read(`css/base/${f}`)).join('\n');

  it('has no hardcoded ease/ease-out keyword in transitions or entry animations', () => {
    // ` ease;` / ` ease,` / ` ease)` in a transition, and the modal's
    // ease-out. ease-in-out (loops, switch) is a different curve and stays.
    const hardcoded = baseCss.match(/\bease(?=[;,)])|\bease-out\b/g) ?? [];
    expect(
      hardcoded,
      'use var(--atom-ease-standard) for transitions, var(--atom-ease-enter) for entry',
    ).toEqual([]);
  });

  it('references ease-standard for generic transitions and ease-enter for entry', () => {
    const standardRefs = baseCss.match(/var\(--atom-ease-standard\)/g) ?? [];
    expect(standardRefs.length).toBeGreaterThanOrEqual(15);
    expect(baseCss).toContain('animation: atom-modal-in var(--atom-duration-fast) var(--atom-ease-enter)');
    expect(baseCss).toMatch(/\.atom-u-animate-in \{[^}]*animation-timing-function:\s*var\(--atom-ease-enter\)/);
  });

  it('slides the sheet panel in with duration-moderate + ease-enter', () => {
    expect(baseCss).toContain('var(--atom-duration-moderate)');
    expect(baseCss).toMatch(/@keyframes atom-sheet-in-side/);
    expect(baseCss).toMatch(/@keyframes atom-sheet-in-bottom/);
    expect(baseCss).toMatch(
      /\.atom-sheet-panel-side \{[^}]*animation: atom-sheet-in-side var\(--atom-duration-moderate\) var\(--atom-ease-enter\)/,
    );
    expect(baseCss).toMatch(
      /\.atom-sheet-panel-bottom \{[^}]*animation: atom-sheet-in-bottom var\(--atom-duration-moderate\) var\(--atom-ease-enter\)/,
    );
  });

  it('ships the token references in the generated bundle too', () => {
    const bundled = read('css/atom-ui.css');
    expect(bundled).toContain('var(--atom-ease-standard)');
    expect(bundled).toContain('var(--atom-ease-enter)');
    expect(bundled).toContain('var(--atom-duration-moderate)');
  });

  it('keeps looping loading curves untouched', () => {
    expect(baseCss).toContain('animation: atom-pulse 1.5s ease-in-out infinite');
    expect(baseCss).toContain('animation: atom-progress-indeterminate 1.2s ease-in-out infinite');
    expect(baseCss).toContain('animation: atom-spin 1s linear infinite');
  });
});
