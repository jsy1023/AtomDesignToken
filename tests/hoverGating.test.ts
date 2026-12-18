import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): no :hover rule in the shipped CSS was gated
 * behind @media (hover: hover). On touch devices a tap leaves the hover
 * background stuck on Pagination/Tabs/Dropdown items, so an unselected item
 * keeps looking selected until the user taps elsewhere (criteria 1, 4).
 * Tailwind's hover: variant on the site already gates itself; the library
 * CSS (css/base/*.css source + css/atom-ui.css bundle) did not.
 */

/** Selectors of every rule, tagged with whether an ancestor @media gates hover. */
function hoverSelectors(css: string): { selector: string; gated: boolean }[] {
  const found: { selector: string; gated: boolean }[] = [];
  const stack: string[] = []; // preludes of enclosing blocks
  let prelude = '';
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const end = css.indexOf(ch, i + 1);
      prelude += css.slice(i, end === -1 ? css.length : end + 1);
      i = end === -1 ? css.length : end + 1;
      continue;
    }
    if (ch === '{') {
      const head = prelude.trim();
      if (head && !head.startsWith('@') && head.includes(':hover')) {
        const gated = stack.some((p) => /^@media[^{]*\(hover:\s*hover\)/.test(p));
        for (const selector of head.split(',')) {
          if (selector.includes(':hover')) found.push({ selector: selector.trim(), gated });
        }
      }
      stack.push(head);
      prelude = '';
    } else if (ch === '}') {
      stack.pop();
      prelude = '';
    } else if (ch === ';' && stack.length === 0) {
      prelude = '';
    } else {
      prelude += ch;
    }
    i += 1;
  }
  return found;
}

describe('hover gating for touch devices', () => {
  const files = [
    'css/base/buttons.css',
    'css/base/forms.css',
    'css/base/surfaces.css',
    'css/atom-ui.css',
  ];

  it.each(files)('gates every :hover rule in %s behind @media (hover: hover)', (file) => {
    const ungated = hoverSelectors(read(file)).filter((r) => !r.gated);
    expect(ungated.map((r) => r.selector)).toEqual([]);
  });

  it('keeps the hover styles themselves (gated, not deleted)', () => {
    expect(hoverSelectors(read('css/atom-ui.css')).length).toBeGreaterThanOrEqual(60);
    expect(hoverSelectors(read('css/base/buttons.css')).length).toBeGreaterThanOrEqual(15);
  });

  it('gates the hover rule in generated theme CSS too', () => {
    const engine = read('lib/services/themeEngine.ts');
    expect(engine).toMatch(
      /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.atom-button-primary:hover/,
    );
    // Studio-generated component variable CSS (offcanvas/toast hover in the
    // bundle) must be gated at generation time, or regeneration ungates it.
    const studio = read('lib/services/studioEngine.ts');
    expect(studio.match(/@media \(hover: hover\) and \(pointer: fine\)/g)).toHaveLength(2);
  });

  it('keeps the non-hover half of mixed rules applying on touch', () => {
    // .atom-select-option-active shares a rule with :hover; the active
    // highlight must still apply where hover cannot.
    for (const file of ['css/base/forms.css', 'css/atom-ui.css']) {
      const css = read(file);
      const activeIdx = css.indexOf('.atom-select-option-active');
      expect(activeIdx).toBeGreaterThan(-1);
      const gatedIdx = css.lastIndexOf('@media (hover: hover)', activeIdx);
      const closeIdx = css.indexOf('}', activeIdx);
      // Either outside any hover media, or the media block already closed.
      expect(gatedIdx === -1 || css.slice(gatedIdx, activeIdx).includes('\n}\n')).toBe(true);
      expect(closeIdx).toBeGreaterThan(activeIdx);
    }
  });
});
