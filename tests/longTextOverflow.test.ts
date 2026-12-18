import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no text surface in the system sets
 * overflow-wrap. A long unbroken string — a URL, email, file path, error
 * code or token id — in an Alert, Toast, Card, dialog, table cell or field
 * message cannot wrap, so it overflows its container, pushes flex siblings
 * (close buttons) out, and forces horizontal scrolling on mobile.
 * Criterion 1 (content escapes the component) + 4 (layout hierarchy
 * breaks). overflow-wrap: anywhere also shrinks min-content, which is what
 * lets flex text children actually wrap instead of overflowing.
 */
describe('long unbroken text wrapping', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const TEXT_SURFACES = [
    '.atom-alert-title',
    '.atom-alert-body',
    '.atom-toast',
    '.atom-card-title',
    '.atom-card-description',
    '.atom-card-content',
    '.atom-modal-title',
    '.atom-modal-body',
    '.atom-sheet-title',
    '.atom-accordion-content',
    '.atom-tabs-content',
    '.atom-table-cell',
    '.atom-table-header-cell',
    '.atom-table-caption',
    '.atom-field-error',
    '.atom-field-helper',
    '.atom-tooltip-bubble',
    '.atom-badge',
    '.atom-btn',
    '.atom-checkbox-label',
    '.atom-checkbox-description',
    '.atom-radio-label',
    '.atom-radio-description',
    '.atom-tree-label',
  ];

  it('wraps long unbroken text on every text surface', () => {
    const start = surfaces.indexOf('/* Long unbroken text');
    expect(start, 'long text block').toBeGreaterThan(-1);
    const block = surfaces.slice(start, surfaces.indexOf('}', start));
    for (const selector of TEXT_SURFACES) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toContain('overflow-wrap: anywhere');
  });

  it('ships the wrapping rules in the bundle too', () => {
    expect(bundled).toContain('overflow-wrap: anywhere');
  });

  it('keeps intentional truncation surfaces truncating', () => {
    // Select/combobox options and the truncate utility ellipsize on purpose;
    // the wrapping block must not list them.
    const start = surfaces.indexOf('/* Long unbroken text');
    const block = surfaces.slice(start, surfaces.indexOf('}', start));
    expect(block).not.toContain('.atom-select-option');
    expect(block).not.toContain('.atom-u-truncate');
  });
});
