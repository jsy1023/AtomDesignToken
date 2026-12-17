import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { BLOCKS_COLLECTION } from '../lib/data/blocks';

/**
 * Block detail pages show copy-paste React/HTML snippets. Init's
 * default mode is atom-CSS-only (no Tailwind), so every class the
 * snippets name must exist in the shipped css/atom-ui.css — Tailwind
 * utilities (flex, px-3, bg-(--accent-primary)) and invented semantic
 * names (atom-chat-block, pricing-card) paste in unstyled with no
 * error telling the user why.
 */
describe('block code snippets', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'css/atom-ui.css'), 'utf-8');
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));

  function missingClasses(snippet: string, attr: 'class' | 'className'): string[] {
    const missing: string[] = [];
    const attrs = snippet.matchAll(
      new RegExp(`${attr}=(?:"([^"]*)"|\\{\`([^\`]*)\`\\}|\\{'([^']*)'\\})`, 'g'),
    );
    for (const m of attrs) {
      const raw = m[1] ?? m[2] ?? m[3] ?? '';
      // Template literals embed ${cond ? 'a b' : 'c'} — collect the
      // quoted class lists inside expressions as well as plain tokens.
      const quoted = [...raw.matchAll(/[?:]\s*'([^']*)'/g)].map((q) => q[1]);
      const plain = raw.replace(/\$\{[^}]*\}/g, ' ');
      for (const group of [plain, ...quoted]) {
        for (const cls of group.split(/\s+/).filter(Boolean)) {
          if (!defined.has(cls)) missing.push(cls);
        }
      }
    }
    return missing;
  }

  it('every react snippet className class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const block of BLOCKS_COLLECTION) {
      for (const cls of missingClasses(block.codeSnippets.react, 'className')) {
        missing.push(`${block.id}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every html snippet class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const block of BLOCKS_COLLECTION) {
      for (const cls of missingClasses(block.codeSnippets.htmlCss, 'class')) {
        missing.push(`${block.id}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
