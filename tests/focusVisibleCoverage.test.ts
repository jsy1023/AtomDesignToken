import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): Button, Accordion, Calendar, Rating, Tree and
 * the form controls define their own :focus-visible ring, but the other
 * button-like surfaces (tabs, toggle group, pagination, bottom nav, menu /
 * listbox options, dialog and alert close buttons, interactive card) had no
 * rule at all. Keyboard focus there fell back to the UA outline, which is
 * clipped by overflow-hidden containers (tabs list, toggle group, command
 * palette) and ignores the theme primary color in dark themes.
 * Criterion 5 (accessibility) + 2 (same pattern, inconsistent rule).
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
];

describe('focus-visible coverage for button-like surfaces', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const focusBlock = (css: string) => {
    const start = css.indexOf('/* Keyboard focus for button-like surfaces');
    expect(start, 'focus-visible block').toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('}', start));
  };

  it('covers every button-like class that lacked its own ring', () => {
    const css = focusBlock(surfaces);
    for (const cls of BUTTON_LIKE) {
      expect(css, cls).toContain(`.${cls}:focus-visible`);
    }
  });

  it('uses a solid theme-primary outline pulled inside clipped containers', () => {
    const css = focusBlock(surfaces);
    expect(css).toContain('outline: 2px solid var(--atom-color-primary');
    // Negative offset: tabs/toggle/palette containers clip outer outlines.
    expect(css).toContain('outline-offset: -2px');
  });

  it('ships in the bundled atom-ui.css', () => {
    const css = focusBlock(bundled);
    expect(css).toContain('.atom-tabs-trigger:focus-visible');
    expect(css).toContain('outline-offset: -2px');
  });
});
