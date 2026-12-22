import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-22): the only coarse-pointer adaptation was the
 * iOS focus-zoom font-size bump. Primary touch targets stayed at desktop
 * sizes (Button sm 28px / md 36px, input 38px, menu/option rows ~32px),
 * below the 44px platform guideline (Apple HIG / WCAG 2.5.5), so taps on
 * phones routinely hit the neighbouring control. Criterion 5
 * (accessibility) + 1 (user blocked by mis-taps).
 */
describe('coarse-pointer touch targets', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const coarseBlocks = (css: string) => {
    const blocks: string[] = [];
    let idx = css.indexOf('@media (pointer: coarse)');
    while (idx > -1) {
      blocks.push(css.slice(idx, css.indexOf('\n}\n', idx)));
      idx = css.indexOf('@media (pointer: coarse)', idx + 1);
    }
    return blocks.join('\n');
  };

  it('ships coarse-pointer rules in source and bundle', () => {
    expect(coarseBlocks(surfaces)).toContain('min-height');
    expect(coarseBlocks(bundled)).toContain('min-height');
  });

  it('raises primary controls to at least 44px on coarse pointers', () => {
    const block = coarseBlocks(surfaces);
    for (const selector of [
      '.atom-btn',
      '.atom-input',
      '.atom-native-select',
      '.atom-tabs-trigger',
      '.atom-pagination-btn',
      '.atom-bottom-nav-item',
      '.atom-accordion-trigger',
      '.atom-dropdown-item',
      '.atom-select-option',
      '.atom-combobox-option',
      '.atom-command-palette-item',
      '.atom-tree-node',
      '.atom-calendar-day',
      '.atom-toggle-group-item',
    ]) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toMatch(/min-height:\s*2\.75rem/);
  });

  it('keeps the iOS focus-zoom font-size guard', () => {
    expect(coarseBlocks(surfaces)).toMatch(/font-size:\s*max\(16px/);
  });
});
