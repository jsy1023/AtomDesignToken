import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): Tooltip exposes `position?: 'top' | 'bottom'`
 * (also in the manifest/plan props) and emits `.atom-tooltip-${position}`,
 * but the shipped CSS only defined `.atom-tooltip-top`. With
 * `position="bottom"` the bubble was absolutely positioned with no
 * top/bottom/left, so it overlapped the trigger instead of sitting
 * centered below it (criteria 1, 2). Both positions must be styled in
 * the base CSS and therefore in the shipped atom-ui.css bundle.
 */
function ruleBody(css: string, selector: string): string {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const match = stripped.match(
    new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`),
  );
  return match ? match[1].replace(/\s+/g, ' ').trim() : '';
}

describe('tooltip position classes in shipped CSS', () => {
  const base = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  it('Tooltip emits a position class for top and bottom', () => {
    const src = read('components/ui/Tooltip.tsx');
    expect(src).toContain("position?: 'top' | 'bottom'");
    expect(src).toContain('atom-tooltip-${position}');
  });

  it.each([
    ['.atom-tooltip-top', 'bottom: calc(100% + 6px)'],
    ['.atom-tooltip-bottom', 'top: calc(100% + 6px)'],
  ])('%s is defined in base CSS, centered on the trigger', (selector, offset) => {
    const body = ruleBody(base, selector);
    expect(body).toContain(offset);
    expect(body).toContain('left: 50%');
    expect(body).toContain('transform: translateX(-50%)');
  });

  it.each(['.atom-tooltip-top', '.atom-tooltip-bottom'])(
    '%s reaches the shipped atom-ui.css bundle',
    (selector) => {
      expect(ruleBody(bundle, selector)).not.toBe('');
    },
  );
});
