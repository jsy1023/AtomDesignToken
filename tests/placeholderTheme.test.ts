import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): only .atom-input styled its ::placeholder.
 * Textarea, Combobox, and CommandPalette placeholders fell back to the
 * browser default gray (and Firefox additionally applies opacity 0.54),
 * so the same form showed token-muted placeholder text in one field and
 * near-invisible default gray in the next — worst in dark theme, where
 * the default gray was chosen for light surfaces. Criterion 4 (design
 * hierarchy) + 5 (placeholder contrast). Every placeholder-bearing field
 * must use the text-muted token at full opacity.
 */
describe('placeholder theme', () => {
  const forms = read('css/base/forms.css');
  const bundled = read('css/atom-ui.css');

  const FIELDS = [
    '.atom-input',
    '.atom-textarea',
    '.atom-combobox-input',
    '.atom-command-palette-input',
  ];

  const block = (css: string) => {
    const start = css.indexOf('/* Placeholder text');
    expect(start, 'placeholder block').toBeGreaterThan(-1);
    return css.slice(start, start + 1200);
  };

  it('styles every placeholder-bearing field with the muted token', () => {
    const css = block(forms);
    for (const field of FIELDS) {
      expect(css).toContain(`${field}::placeholder`);
    }
    expect(css).toContain('color: var(--atom-text-muted)');
  });

  it('pins opacity so Firefox does not fade the placeholder further', () => {
    const css = block(forms);
    expect(css).toContain('opacity: 1');
  });

  it('ships the same rules in the bundled atom-ui.css', () => {
    const css = block(bundled);
    for (const field of FIELDS) {
      expect(css).toContain(`${field}::placeholder`);
    }
    expect(css).toContain('color: var(--atom-text-muted)');
    expect(css).toContain('opacity: 1');
  });
});
