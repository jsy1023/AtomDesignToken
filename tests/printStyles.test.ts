import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no @media print rules anywhere in the shipped
 * CSS. Printing a screen built with atomsystem therefore prints the app
 * chrome on every page (fixed Navbar/Sidebar/BottomNav repeat and overlay
 * content, the floating ThemeSwitcher and Toaster sit on top), popup menus
 * and tooltips print as stray boxes, dialog overlays print their dark
 * backdrop with content clipped to the viewport, tables are clipped by
 * their scroll wrapper instead of flowing across pages, and filled
 * buttons/badges lose their background (browsers drop backgrounds by
 * default) leaving white text invisible on paper.
 * Criterion 1 (user blocked: printed report/dashboard is unusable).
 */
describe('print styles coverage', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const blockOf = (css: string) => {
    const idx = css.lastIndexOf('@media print');
    expect(idx).toBeGreaterThan(-1);
    return css.slice(idx);
  };

  it('ships a print block in source and bundle', () => {
    blockOf(surfaces);
    blockOf(bundled);
  });

  it('hides fixed app chrome and transient popups', () => {
    const block = blockOf(surfaces);
    for (const selector of [
      '.atom-navbar',
      '.atom-sidebar',
      '.atom-bottom-nav',
      '.atom-toaster',
      '.atom-command-palette-backdrop',
      '.atom-dropdown-menu',
      '.atom-select-menu',
      '.atom-combobox-menu',
      '.atom-tooltip-bubble',
      '[data-component="theme-switcher"]',
    ]) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toMatch(/display:\s*none\s*!important/);
  });

  it('prints open dialogs as plain content, not a dark fixed overlay', () => {
    const block = blockOf(surfaces);
    for (const selector of ['.atom-modal-overlay', '.atom-sheet-overlay']) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toMatch(/position:\s*static/);
    expect(block).toMatch(/background:\s*transparent/);
  });

  it('lets tables and cards flow across pages without clipping', () => {
    const block = blockOf(surfaces);
    expect(block).toMatch(/\.atom-table-wrap\s*\{[^}]*overflow:\s*visible/);
    expect(block).toMatch(/\.atom-table-head\s*\{[^}]*display:\s*table-header-group/);
    expect(block).toMatch(/break-inside:\s*avoid/);
  });

  it('keeps filled surfaces legible when backgrounds would be dropped', () => {
    const block = blockOf(surfaces);
    expect(block).toMatch(/print-color-adjust:\s*exact/);
  });
});
