import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): LayoutHeader is sticky by default and
 * BottomNav is position:fixed, but the shipped CSS had no scroll-padding
 * at all. Anchor jumps (#section), keyboard focus scrolling, and
 * find-in-page therefore parked the target underneath the sticky header
 * (or behind the bottom nav), so the heading the user just navigated to
 * was hidden until they scrolled again. Criterion 1 (user blocked) + 5
 * (keyboard focus must stay visible). The offset must apply only when
 * the chrome is actually on the page (:has), so projects without a
 * sticky header / bottom nav keep native scroll positions.
 */
describe('scroll padding for sticky/fixed chrome', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const block = (css: string) => {
    const start = css.indexOf('/* Scroll padding');
    expect(start, 'scroll padding block').toBeGreaterThan(-1);
    return css.slice(start, start + 1400);
  };

  it('offsets anchor/focus scrolling below the sticky header only when present', () => {
    const css = block(surfaces);
    expect(css).toContain('html:has(.atom-layout-header-sticky)');
    expect(css).toContain('html:has(.atom-navbar.atom-u-sticky)');
    expect(css).toContain('scroll-padding-top:');
    expect(css).toContain('var(--atom-space-');
  });

  it('offsets scrolling above the fixed bottom nav incl. safe-area', () => {
    const css = block(surfaces);
    expect(css).toContain('html:has(.atom-bottom-nav)');
    expect(css).toContain('scroll-padding-bottom:');
    expect(css).toContain('env(safe-area-inset-bottom)');
  });

  it('ships in the bundled atom-ui.css', () => {
    const css = block(bundled);
    expect(css).toContain('scroll-padding-top:');
    expect(css).toContain('scroll-padding-bottom:');
  });
});
