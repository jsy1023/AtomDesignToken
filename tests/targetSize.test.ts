import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): WCAG 2.5.8 (AA) requires pointer targets of
 * at least 24x24 CSS px. Calendar days (36px), pagination (32px) and the
 * alert close button (24px) already meet it, but the standalone small
 * controls did not: the tree expand toggle was 16x16, rating stars were
 * ~20px of bare glyph, the modal close button had no size at all (~16px),
 * and checkbox (16px) / radio (18px) / switch (20px tall) relied on their
 * label row — a label-less or icon-only use left a sub-24px target.
 * Criterion 5 (accessibility) + 2 (same pattern, inconsistent rule).
 */
describe('minimum 24px pointer targets (WCAG 2.5.8)', () => {
  const surfaces = read('css/base/surfaces.css');
  const forms = read('css/base/forms.css');
  const bundled = read('css/atom-ui.css');

  const block = (css: string, marker: string) => {
    const start = css.indexOf(marker);
    expect(start, marker).toBeGreaterThan(-1);
    return css.slice(start, start + 1600);
  };

  it('tree toggle, rating star and modal close are at least 1.5rem', () => {
    const css = block(surfaces, '/* Minimum pointer target');
    for (const cls of ['atom-tree-toggle', 'atom-rating-star', 'atom-modal-close']) {
      expect(css, cls).toContain(`.${cls}`);
    }
    expect(css).toContain('min-width: 1.5rem');
    expect(css).toContain('min-height: 1.5rem');
    // The tree spacer must match the toggle so leaf rows stay aligned.
    expect(block(surfaces, '.atom-tree-toggle-spacer')).toContain('width: 1.5rem');
  });

  it('checkbox, radio and switch expand their hit area to 24px without growing the glyph', () => {
    const css = block(forms, '/* Minimum pointer target');
    // 16px box + 4px each side, 18px radio + 3px, 20px switch + 2px vertical.
    expect(css).toContain('.atom-checkbox::after');
    // -4px via the space-1 token (4px) instead of a raw -0.25rem literal.
    expect(css).toContain('inset: calc(var(--atom-space-1) * -1)');
    expect(read('css/tokens.css')).toMatch(/--atom-space-1:\s*4px/);
    expect(css).toContain('.atom-radio::after');
    expect(css).toContain('inset: -0.1875rem');
    expect(css).toContain('.atom-switch::after');
    expect(css).toContain('inset: -0.125rem 0');
  });

  it('ships in the bundled atom-ui.css', () => {
    expect(bundled).toContain('/* Minimum pointer target');
    expect(bundled).toContain('.atom-checkbox::after');
    expect(bundled).toContain('.atom-tree-toggle');
  });
});
