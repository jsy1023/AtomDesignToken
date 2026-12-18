import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no interactive element in the system sets
 * touch-action or -webkit-tap-highlight-color. On mobile, rapidly tapping
 * a Button, Pagination, Stepper, Rating star or BottomNav item triggers
 * double-tap zoom (the page jumps scale mid-task), and iOS/Android paint
 * their default grey tap highlight over the component's own active state.
 * Criterion 1 (user's tap zooms instead of acting) + 2 (every interactive
 * element should follow the same touch rule). touch-action: manipulation
 * keeps pan and pinch-zoom, disabling only double-tap zoom.
 */
describe('touch interaction on interactive elements', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const INTERACTIVE = [
    '.atom-btn',
    '.atom-tabs-trigger',
    '.atom-accordion-trigger',
    '.atom-calendar-day',
    '.atom-calendar-nav-btn',
    '.atom-bottom-nav-item',
    '.atom-dropdown-trigger',
    '.atom-dropdown-item',
    '.atom-combobox-option',
    '.atom-command-palette-item',
    '.atom-rating-star',
    '.atom-toggle-group-item',
    '.atom-tree-node',
    '.atom-switch',
    '.atom-checkbox',
    '.atom-radio',
    '.atom-card-interactive',
  ];

  it('disables double-tap zoom and the default tap highlight', () => {
    const start = surfaces.indexOf('/* Touch interaction');
    expect(start, 'touch interaction block').toBeGreaterThan(-1);
    const block = surfaces.slice(start, surfaces.indexOf('}', start));
    for (const selector of INTERACTIVE) {
      expect(block, selector).toContain(selector);
    }
    expect(block).toContain('touch-action: manipulation');
    expect(block).toContain('-webkit-tap-highlight-color: transparent');
  });

  it('ships the touch rules in the bundle too', () => {
    expect(bundled).toContain('touch-action: manipulation');
    expect(bundled).toContain('-webkit-tap-highlight-color: transparent');
  });
});
