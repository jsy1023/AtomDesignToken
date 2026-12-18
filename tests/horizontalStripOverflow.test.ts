import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): horizontal strip surfaces — TabsList,
 * ToggleGroup, Stepper, Breadcrumb, Pagination, BottomNav labels — had no
 * overflow handling at all. On a 390px phone, many tabs / long Korean
 * labels / a deep breadcrumb made the strip wider than the viewport, so
 * the whole page scrolled horizontally (or labels were squished into
 * multi-line columns). Criterion 1 (user blocked: page-level horizontal
 * scroll) + 4 (layout hierarchy breaks).
 *
 * Scrollable strips (tabs, toggle group, stepper) scroll inside their own
 * box with non-shrinking, non-wrapping items; wrapping strips
 * (breadcrumb, pagination) wrap to the next line; bottom-nav labels
 * truncate inside their equal-width cell.
 */
describe('horizontal strip overflow on narrow screens', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  /** First rule body for an exact selector at line start. */
  const rule = (css: string, selector: string) => {
    const start = css.indexOf(`\n${selector} {`);
    expect(start, selector).toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('}', start));
  };

  const SCROLL_STRIPS = ['.atom-tabs-list', '.atom-toggle-group', '.atom-stepper'];
  const STRIP_ITEMS = ['.atom-tabs-trigger', '.atom-toggle-group-item', '.atom-stepper-step'];

  it('scrollable strips stay inside their container', () => {
    for (const selector of SCROLL_STRIPS) {
      const body = rule(surfaces, selector);
      expect(body, selector).toContain('max-width: 100%');
      expect(body, selector).toContain('overflow-x: auto');
      expect(body, selector).toContain('overscroll-behavior-x: contain');
    }
  });

  it('strip items neither shrink nor wrap their labels', () => {
    for (const selector of STRIP_ITEMS) {
      const body = rule(surfaces, selector);
      expect(body, selector).toContain('flex-shrink: 0');
      expect(body, selector).toContain('white-space: nowrap');
    }
  });

  it('breadcrumb and pagination wrap instead of overflowing', () => {
    expect(rule(surfaces, '.atom-breadcrumb-list')).toContain('flex-wrap: wrap');
    expect(rule(surfaces, '.atom-pagination')).toContain('flex-wrap: wrap');
  });

  it('bottom-nav labels truncate inside their cell', () => {
    expect(rule(surfaces, '.atom-bottom-nav-item')).toContain('min-width: 0');
    const label = rule(surfaces, '.atom-bottom-nav-label');
    expect(label).toContain('max-width: 100%');
    expect(label).toContain('overflow: hidden');
    expect(label).toContain('text-overflow: ellipsis');
    expect(label).toContain('white-space: nowrap');
    expect(read('components/ui/BottomNav.tsx')).toContain('atom-bottom-nav-label');
  });

  it('ships the same rules in the bundle', () => {
    for (const selector of [...SCROLL_STRIPS, ...STRIP_ITEMS, '.atom-bottom-nav-label']) {
      expect(bundled, selector).toContain(`${selector} {`);
    }
    expect(rule(bundled, '.atom-tabs-list')).toContain('overflow-x: auto');
    expect(rule(bundled, '.atom-stepper')).toContain('overflow-x: auto');
    expect(rule(bundled, '.atom-breadcrumb-list')).toContain('flex-wrap: wrap');
    expect(rule(bundled, '.atom-pagination')).toContain('flex-wrap: wrap');
  });
});
