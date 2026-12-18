import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no scroll container in the system sets
 * overscroll-behavior, so scrolling to the end of a Modal body, Sheet /
 * Offcanvas panel, Select / Combobox / CommandPalette menu, Sidebar or
 * wide Table chains into the page behind it — the background scrolls
 * (and on mobile pull-to-refresh can fire) while the user is still
 * interacting with the overlay. Criterion 1 (user loses their place)
 * + 2 (every scroll region should follow the same rule).
 */
describe('overscroll containment on scroll regions', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const ruleOf = (css: string, selector: string) => {
    const idx = css.indexOf(selector);
    expect(idx, selector).toBeGreaterThan(-1);
    return css.slice(idx, css.indexOf('}', idx));
  };

  it('contains scrolling inside component scroll regions', () => {
    for (const selector of [
      '.atom-modal-body {',
      '.atom-table-wrap {',
      '.atom-combobox-menu {',
      '.atom-command-palette-list {',
    ]) {
      expect(ruleOf(surfaces, selector), selector).toContain(
        'overscroll-behavior: contain',
      );
    }
  });

  it('contains scrolling for the overflow utilities panels are built with', () => {
    // Offcanvas, Sidebar, ThemeSwitcher and TokenSelect scroll areas are
    // composed from these utilities, so the rule lives on the utilities.
    for (const selector of [
      '.atom-u-overflow-y-auto {',
      '.atom-u-overflow-x-auto {',
      '.atom-u-overflow-auto {',
    ]) {
      expect(ruleOf(surfaces, selector), selector).toContain(
        'overscroll-behavior:contain',
      );
    }
  });

  it('ships the containment rules in the bundle too', () => {
    expect(bundled).toContain('overscroll-behavior: contain');
    expect(bundled).toContain('overscroll-behavior:contain');
  });
});
