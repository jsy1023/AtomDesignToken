import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): the shipped CSS has no word-break rule at
 * all. Browsers break Korean text between any two Hangul syllables, so a
 * narrow card, dialog or table cell splits an eojeol (word unit) across
 * lines — "디자인 시스템을" wrapping as "디자인 시스 / 템을" — which reads
 * as broken typesetting in the system's primary language. The standard
 * Korean recipe is word-break: keep-all (break at spaces) paired with the
 * overflow-wrap: anywhere the text surfaces already carry, so a single
 * eojeol longer than the line still breaks instead of overflowing.
 * Criterion 4 (typographic hierarchy/readability) + 1 (mobile layout).
 *
 * Scoped to :lang(ko) only: Japanese has no spaces and relies on breaking
 * between characters, so keep-all there would overflow narrow containers,
 * and Latin text is unaffected either way. The :lang() suffix form matches
 * the element itself via its inherited language, so it works whether lang
 * is set on <html> or on a subtree.
 */
describe('Korean eojeol line breaking', () => {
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
    '.atom-field-label',
    '.atom-switch-label',
    '.atom-tooltip-bubble',
    '.atom-badge',
    '.atom-btn',
    '.atom-checkbox-label',
    '.atom-checkbox-description',
    '.atom-radio-label',
    '.atom-radio-description',
    '.atom-tree-label',
    '.atom-h1',
    '.atom-h2',
    '.atom-h3',
    '.atom-body-1',
    '.atom-body-2',
  ];

  const block = () => {
    const start = surfaces.indexOf('/* Korean eojeol');
    expect(start, 'korean word-break block').toBeGreaterThan(-1);
    return surfaces.slice(start, surfaces.indexOf('}', start));
  };

  it('keeps Korean words whole on every text surface', () => {
    const css = block();
    for (const selector of TEXT_SURFACES) {
      expect(css, selector).toContain(`${selector}:lang(ko)`);
    }
    expect(css).toContain('word-break: keep-all');
  });

  it('does not apply keep-all to Japanese or unscoped text', () => {
    const css = block();
    expect(css).not.toContain(':lang(ja)');
    expect(css).not.toContain(':lang(en)');
    // Every selector in the block carries the ko scope; a bare selector
    // line would leak keep-all into ja/en subtrees.
    const selectorLines = css
      .slice(css.indexOf('*/') + 2, css.indexOf('{'))
      .split(',')
      .map((line) => line.trim())
      .filter(Boolean);
    expect(selectorLines.length).toBeGreaterThan(0);
    for (const line of selectorLines) {
      expect(line, line).toMatch(/:lang\(ko\)$/);
    }
  });

  it('keeps intentional truncation surfaces truncating', () => {
    const css = block();
    expect(css).not.toContain('.atom-select-option');
    expect(css).not.toContain('.atom-u-truncate');
  });

  it('ships the keep-all rules in the bundle too', () => {
    expect(bundled).toContain('word-break: keep-all');
    expect(bundled).toContain('.atom-card-title:lang(ko)');
  });
});
