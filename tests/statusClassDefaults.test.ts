import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): Button/Input/Badge/Alert/Toast expose a
 * `status` prop that emits `.atom-status--*`, and the manifest documents
 * those values, but the shipped CSS only styled the classes through the
 * studio engine's injected stylesheet. In a consumer project
 * (atom-ui.css only) `<Badge status="disabled" />` and
 * `<Alert status="loading" />` rendered with no visual change
 * (criteria 1, 2). Shipped defaults mirror the studio declarations
 * without its global `:disabled` selector or hover shadow; the studio's
 * later injected rules still win on equal specificity.
 */
const STATUS_RULES: Record<string, string[]> = {
  '.atom-status--hover': ['filter: brightness(0.95)', 'cursor: pointer'],
  '.atom-status--active': ['transform: scale(0.97)', 'filter: brightness(0.9)'],
  '.atom-status--focus': [
    'outline: 2px solid var(--accent-primary, var(--atom-color-primary))',
    'outline-offset: 2px',
  ],
  '.atom-status--disabled': [
    'opacity: 0.45 !important',
    'cursor: not-allowed !important',
    'pointer-events: none !important',
  ],
  '.atom-status--loading': [
    'opacity: 0.85 !important',
    'cursor: wait !important',
    'pointer-events: none !important',
  ],
};

function ruleBodies(css: string, selector: string): string[] {
  const bodies: string[] = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.includes(selector)) bodies.push(m[2]);
  }
  return bodies;
}

describe('status class shipped defaults', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  for (const [selector, declarations] of Object.entries(STATUS_RULES)) {
    it(`${selector} is styled in css/base and the bundle`, () => {
      for (const css of [surfaces, bundle]) {
        const bodies = ruleBodies(css, selector);
        expect(bodies.length, `${selector} rule missing`).toBeGreaterThan(0);
        for (const declaration of declarations) {
          expect(bodies.join('\n')).toContain(declaration);
        }
        expect(bodies.join('\n')).not.toContain('box-shadow');
      }
    });
  }

  it('does not ship the studio global :disabled status rule', () => {
    for (const css of [surfaces, bundle]) {
      expect(ruleBodies(css, ':disabled')).toEqual([]);
    }
  });
});
