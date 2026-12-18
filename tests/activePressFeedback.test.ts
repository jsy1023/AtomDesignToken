import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): hover feedback is gated to fine pointers and
 * the UA tap highlight is transparent (touch-interaction block), but only
 * .atom-btn defined an :active press state. Every other button-like surface
 * (tabs, toggle items, pagination, bottom nav, menu/listbox options, close
 * buttons, interactive card, accordion/calendar/tree rows) therefore gave
 * no visible feedback at all while pressed on touch — the tap highlight was
 * removed in favor of "the component's own active state" that did not exist.
 * Criterion 1 (user cannot tell the tap registered) + 2 (same pattern,
 * inconsistent rule).
 */
const BUTTON_LIKE = [
  'atom-tabs-trigger',
  'atom-toggle-group-item',
  'atom-pagination-btn',
  'atom-bottom-nav-item',
  'atom-alert-close',
  'atom-modal-close',
  'atom-dropdown-trigger',
  'atom-dropdown-item',
  'atom-select-option',
  'atom-combobox-option',
  'atom-command-palette-item',
  'atom-card-interactive',
  'atom-accordion-trigger',
  'atom-calendar-day',
  'atom-calendar-nav-btn',
  'atom-tree-node',
  'atom-tree-toggle',
];

describe('active press feedback for button-like surfaces', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const activeBlock = (css: string) => {
    const start = css.indexOf('/* Press feedback for button-like surfaces');
    expect(start, 'active press block').toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('}', start));
  };

  it('covers every button-like class that lacked an :active state', () => {
    const css = activeBlock(surfaces);
    for (const cls of BUTTON_LIKE) {
      expect(css, cls).toContain(
        `.${cls}:active:not(:disabled):not([aria-disabled="true"])`,
      );
    }
  });

  it('tints from the theme text color so selected fills stay readable', () => {
    const css = activeBlock(surfaces);
    // Inset overlay instead of a background swap: a selected pagination/tab
    // fill (primary bg, on-primary text) must not flash to a light surface
    // with white text while pressed, and dark themes tint the other way.
    expect(css).toContain(
      'box-shadow: inset 0 0 0 999px color-mix(in srgb, var(--atom-text-primary) 8%, transparent)',
    );
  });

  it('ships in the bundled atom-ui.css', () => {
    const css = activeBlock(bundled);
    expect(css).toContain('.atom-tabs-trigger:active');
    expect(css).toContain('.atom-bottom-nav-item:active');
  });
});
