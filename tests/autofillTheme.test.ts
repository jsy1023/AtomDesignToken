import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no autofill rule existed anywhere in css/.
 * Chrome/Safari force a pale-yellow background and dark text on autofilled
 * fields (email, password, address on .atom-input, address .atom-textarea,
 * Combobox country-name, DatePicker bday, NativeSelect), ignoring the
 * surface tokens — in dark theme the field flashes light yellow with
 * near-black text. Criterion 1 (user-facing breakage on a common flow) +
 * 4 (theme hierarchy collapses). The inset box-shadow covers the forced
 * background with each surface's own background token; text-fill and caret
 * follow text-primary; the focus ring must survive autofill:focus.
 */
describe('autofill theme', () => {
  const forms = read('css/base/forms.css');
  const bundled = read('css/atom-ui.css');

  const SURFACE_FIELDS = ['.atom-input', '.atom-textarea'];
  const PRIMARY_FIELDS = [
    '.atom-combobox-input',
    '.atom-date-picker-input',
    '.atom-native-select',
  ];

  const block = (css: string) => {
    const start = css.indexOf('/* Browser autofill');
    expect(start, 'autofill block').toBeGreaterThan(-1);
    return css.slice(start, start + 4000);
  };

  it('covers the forced autofill background with each surface token', () => {
    const css = block(forms);
    for (const field of SURFACE_FIELDS) {
      expect(css).toContain(`${field}:-webkit-autofill`);
    }
    for (const field of PRIMARY_FIELDS) {
      expect(css).toContain(`${field}:-webkit-autofill`);
    }
    expect(css).toContain('inset 0 0 0 1000px var(--atom-bg-surface)');
    expect(css).toContain('inset 0 0 0 1000px var(--atom-bg-primary)');
    expect(css).toContain('-webkit-text-fill-color: var(--atom-text-primary)');
    expect(css).toContain('caret-color: var(--atom-text-primary)');
  });

  it('keeps a visible focus ring on autofilled fields', () => {
    const css = block(forms);
    expect(css).toContain(':-webkit-autofill:focus');
    expect(css).toContain('color-mix(in srgb, var(--atom-primary) 16%, transparent)');
  });

  it('ships the same rules in the bundled atom-ui.css', () => {
    const css = block(bundled);
    expect(css).toContain('.atom-input:-webkit-autofill');
    expect(css).toContain('inset 0 0 0 1000px var(--atom-bg-surface)');
    expect(css).toContain('inset 0 0 0 1000px var(--atom-bg-primary)');
  });
});
