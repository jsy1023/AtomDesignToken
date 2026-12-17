import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { GALLERY_COMPONENTS } from '../lib/data/components';

/**
 * The gallery shows copy-paste React/HTML/Vue snippets. Every class
 * they name must exist in the shipped css/atom-ui.css: invented names
 * (atom-button, atom-tab, atom-navbar-link, Tailwind's flex/gap-2, ...)
 * paste into a project with atom-ui.css linked and render unstyled,
 * with no error telling the user why. React snippets are the primary
 * copy path, and init's default mode is atom-CSS-only (no Tailwind),
 * so their className values are held to the same rule.
 */
describe('gallery snippets', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'css/atom-ui.css'), 'utf-8');
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));

  function classesIn(snippet: string): string[] {
    return [...snippet.matchAll(/class="([^"]*)"/g)].flatMap((m) =>
      m[1].split(/\s+/).filter(Boolean),
    );
  }

  it('every htmlSnippet class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const c of GALLERY_COMPONENTS) {
      if (!c.htmlSnippet) continue;
      for (const cls of classesIn(c.htmlSnippet)) {
        if (!defined.has(cls)) missing.push(`${c.id}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every reactSnippet className class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const c of GALLERY_COMPONENTS) {
      if (!c.reactSnippet) continue;
      const attrs = c.reactSnippet.matchAll(
        /className=(?:"([^"]*)"|\{`([^`]*)`\}|\{'([^']*)'\})/g,
      );
      for (const m of attrs) {
        const raw = m[1] ?? m[2] ?? m[3] ?? '';
        for (const cls of raw.split(/\s+/).filter(Boolean)) {
          if (cls.includes('${')) continue;
          if (!defined.has(cls)) missing.push(`${c.id}: ${cls}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('every vueSnippet class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const c of GALLERY_COMPONENTS) {
      if (!c.vueSnippet) continue;
      for (const cls of classesIn(c.vueSnippet)) {
        if (!defined.has(cls)) missing.push(`${c.id}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
