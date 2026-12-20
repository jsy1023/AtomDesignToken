import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): the tree toggle, spacer and icon rules
 * declared `shrink: 0`, which is not a CSS property (the flex property
 * is `flex-shrink`), so browsers dropped the declaration and the
 * 16px toggle/icon could squash in narrow tree rows while the label
 * ellipsized (criteria 1, 2, 4). No shipped CSS may use the invalid
 * property, and the three tree rules must pin flex-shrink: 0.
 */
const TREE_RULES = ['.atom-tree-toggle', '.atom-tree-toggle-spacer', '.atom-tree-icon'];

function ruleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  return m ? m[1] : null;
}

describe('tree flex-shrink', () => {
  const base = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  for (const selector of TREE_RULES) {
    it(`${selector} pins flex-shrink: 0 in css/base`, () => {
      const body = ruleBody(base, selector);
      expect(body, `${selector} rule missing`).not.toBeNull();
      expect(body).toContain('flex-shrink: 0');
    });

    it(`${selector} pins flex-shrink: 0 in the shipped bundle`, () => {
      const body = ruleBody(bundle, selector);
      expect(body, `${selector} rule missing in bundle`).not.toBeNull();
      expect(body).toContain('flex-shrink: 0');
    });
  }

  it('no shipped CSS uses the invalid `shrink` property', () => {
    for (const css of [base, bundle]) {
      expect(css).not.toMatch(/(^|[\s;{])shrink\s*:/m);
    }
  });
});
