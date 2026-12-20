import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the tooltip bubble is free-text content
 * (`content: ReactNode`, plan-exposed), but `.atom-tooltip-bubble` set
 * `white-space: nowrap` with no max-width. A sentence-length tooltip
 * rendered as one line wider than the viewport, centered on the trigger
 * with translateX(-50%), so both ends were cut off and the page gained
 * horizontal overflow (criteria 1, 4). The bubble must size to its
 * content up to a bounded width and wrap beyond it, in the base CSS and
 * therefore in the shipped atom-ui.css bundle.
 */
function ruleBody(css: string, selector: string): string {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const match = stripped.match(
    new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`),
  );
  return match ? match[1].replace(/\s+/g, ' ').trim() : '';
}

describe('tooltip bubble wraps long content', () => {
  const base = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  it.each([
    ['base CSS', base],
    ['shipped bundle', bundle],
  ])('%s bounds the bubble width and allows wrapping', (_label, css) => {
    const body = ruleBody(css, '.atom-tooltip-bubble');
    expect(body).not.toBe('');
    expect(body).not.toContain('white-space: nowrap');
    expect(body).toContain('width: max-content');
    expect(body).toContain('max-width: min(16rem, calc(100vw - var(--atom-space-8)))');
    expect(body).toContain('overflow-wrap: break-word');
  });
});
