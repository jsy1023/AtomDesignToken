import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): forced-colors (Windows High Contrast) is
 * handled, but `prefers-contrast: more` (macOS/iOS "Increase contrast")
 * had zero rules. Users who explicitly ask the OS for stronger contrast
 * still got gray-200 subtle borders (~1.2:1 on white, effectively
 * invisible), gray-500 muted text, and translucent color-mix focus rings.
 * Criterion 5 (accessibility) + 1 (explicit OS preference ignored).
 * The fix remaps the semantic vars themselves (muted -> secondary,
 * borders derived from text-primary so it works in light and dark
 * themes alike) instead of restyling components one by one.
 */
describe('prefers-contrast: more', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const block = (css: string) => {
    const start = css.indexOf('@media (prefers-contrast: more)');
    expect(start, 'prefers-contrast block').toBeGreaterThan(-1);
    return css.slice(start, start + 1600);
  };

  it('strengthens muted text and borders via semantic vars on root and themes', () => {
    const css = block(surfaces);
    // Theme presets set vars on [data-atom-theme]; :root alone would lose.
    expect(css).toContain('[data-atom-theme]');
    expect(css).toContain('--atom-text-muted: var(--atom-text-secondary)');
    expect(css).toContain('--atom-border-subtle:');
    expect(css).toContain('--atom-border-strong:');
    // Border strength derived from text-primary flips with the theme.
    expect(css).toContain('color-mix(in srgb, var(--atom-text-primary)');
  });

  it('gives keyboard focus a solid outline instead of a translucent ring', () => {
    const css = block(surfaces);
    expect(css).toContain(':focus-visible');
    expect(css).toContain('outline: 2px solid');
  });

  it('ships in the bundled atom-ui.css', () => {
    const css = block(bundled);
    expect(css).toContain('--atom-text-muted: var(--atom-text-secondary)');
    expect(css).toContain('outline: 2px solid');
  });
});
