import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): every text-entry control ships below 16px
 * (Input/Textarea/Combobox/DatePicker at 0.875rem, native Select at
 * typography-xs = 12px). iOS Safari auto-zooms the page when a focused
 * field's font-size is under 16px, so tapping any atomsystem field on an
 * iPhone jumps the layout and leaves the page zoomed after blur.
 * CommandPalette already uses typography-base (16px) and does not zoom.
 * Criterion 1 (user blocked: mobile form entry breaks the layout).
 */
describe('iOS focus zoom prevention', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const blockOf = (css: string) => {
    const idx = css.lastIndexOf('@media (pointer: coarse)');
    expect(idx).toBeGreaterThan(-1);
    return css.slice(idx);
  };

  it('ships a coarse-pointer block in source and bundle', () => {
    blockOf(surfaces);
    blockOf(bundled);
  });

  it('raises every text-entry control to at least 16px on touch devices', () => {
    const block = blockOf(surfaces);
    for (const selector of [
      '.atom-input',
      '.atom-textarea',
      '.atom-combobox-input',
      '.atom-date-picker-input',
      '.atom-native-select',
    ]) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toMatch(/font-size:\s*max\(16px,/);
  });

  it('keeps the desktop 14px design size outside the touch block', () => {
    const forms = read('css/base/forms.css');
    // Wired to the typography-sm token (14px) instead of a raw rem literal,
    // so studio type-size edits reach the field; the design size stays 14px.
    expect(forms).toMatch(/\.atom-input \{[^}]*font-size: var\(--atom-typography-sm\)/);
    expect(read('css/tokens.css')).toMatch(/--atom-typography-sm:\s*14px/);
  });
});
