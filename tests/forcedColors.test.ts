import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no forced-colors (Windows High Contrast)
 * support anywhere in the shipped CSS. In forced-colors mode the UA strips
 * box-shadows and forces author backgrounds to Canvas/ButtonFace, so:
 *  - focus rings drawn only with box-shadow (Button, Switch, Checkbox,
 *    Radio, Calendar day, ring utilities) disappear entirely;
 *  - checked/selected/active states conveyed only by background color
 *    (Switch, Checkbox, Radio, Calendar selected day, Pagination current,
 *    Tabs/ToggleGroup active, Tree selected, option highlight, Stepper
 *    done, Progress fill) become indistinguishable from unselected;
 *  - Skeleton and the Calendar "today" inset ring vanish.
 * Criterion 5 (accessibility) + 1 (user blocked: cannot see focus or state).
 */
describe('forced-colors coverage', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const blockOf = (css: string) => {
    const idx = css.lastIndexOf('@media (forced-colors: active)');
    expect(idx).toBeGreaterThan(-1);
    return css.slice(idx);
  };

  it('ships a forced-colors block in source and bundle', () => {
    blockOf(surfaces);
    blockOf(bundled);
  });

  it('restores a visible focus outline (box-shadow rings are stripped)', () => {
    const block = blockOf(surfaces);
    expect(block).toMatch(/\[class\*="atom-"\]:focus-visible\s*\{[^}]*outline:\s*2px solid Highlight/);
  });

  it('keeps checked/selected/active states distinguishable with system colors', () => {
    const block = blockOf(surfaces);
    for (const selector of [
      '.atom-switch-checked',
      '.atom-checkbox:checked',
      '.atom-radio:checked',
      '.atom-calendar-day-selected',
      '.atom-pagination-active',
      '.atom-tabs-trigger-active',
      '.atom-toggle-group-active',
      '.atom-tree-node.is-selected',
      '.atom-combobox-option-active',
      '.atom-select-option-active',
      '.atom-command-palette-item--active',
      '.atom-progress-bar',
    ]) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toMatch(/background:\s*Highlight/);
    expect(block).toMatch(/color:\s*HighlightText/);
  });

  it('keeps skeleton, today ring, and disabled state perceptible', () => {
    const block = blockOf(surfaces);
    expect(block).toMatch(/\.atom-skeleton\s*\{[^}]*border:[^}]*GrayText/);
    expect(block).toMatch(/\.atom-calendar-day-today\s*\{[^}]*outline:/);
    expect(block).toMatch(/:disabled[^{]*\{[^}]*color:\s*GrayText/);
  });
});
