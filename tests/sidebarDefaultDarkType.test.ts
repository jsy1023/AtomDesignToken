import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

function ruleBodies(css: string, selector: string): string[] {
  const bodies: string[] = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.some((s) => s === selector || s.startsWith(`${selector}:`))) {
      bodies.push(m[2]);
    }
  }
  return bodies;
}

/**
 * Pattern audit (2026-12-19): Sidebar's default variant and its registered
 * dark types had no shipped CSS. pills/bordered/floating got consumer
 * defaults earlier, but `.atom-sidebar--default` (the variant every plain
 * <Sidebar /> renders) never consumed its scoped token vars, so the active
 * item fill only existed in the studio preview. Worse, the manifest
 * registers types dark-side/dark-sidebar and plan validation accepts them,
 * yet no rule anywhere styled `.atom-sidebar--type-dark-*` — and Sidebar
 * drops its background utility whenever componentType is set, so a dark
 * sidebar rendered transparent with inherited (dark-on-dark) text in a
 * consumer project (criteria 1, 2, 4).
 */
const RULES: Record<string, string[]> = {
  '.atom-sidebar.atom-sidebar--default': [
    'background-color: var(--atom-sidebar-default-background)',
    'border-color: var(--atom-sidebar-default-borderColor)',
    'color: var(--atom-sidebar-default-textColor)',
  ],
  '.atom-sidebar.atom-sidebar--default [aria-current="page"]': [
    'background-color: var(--atom-sidebar-default-activeBackground)',
    'color: var(--atom-sidebar-default-activeText)',
  ],
  '.atom-sidebar.atom-sidebar--type-dark-side': [
    'background-color: var(--atom-palette-gray-900,',
    'border-color: var(--atom-palette-gray-800,',
    'color: var(--atom-palette-gray-200,',
    '--text-primary: var(--atom-palette-gray-200,',
    '--border-subtle: var(--atom-palette-gray-800,',
  ],
  '.atom-sidebar.atom-sidebar--type-dark-sidebar': [
    'background-color: var(--atom-palette-gray-900,',
    'border-color: var(--atom-palette-gray-800,',
    'color: var(--atom-palette-gray-200,',
    '--text-primary: var(--atom-palette-gray-200,',
    '--border-subtle: var(--atom-palette-gray-800,',
  ],
  '.atom-sidebar.atom-sidebar--type-dark-side [aria-current="page"]': [
    'background-color: var(--atom-palette-blue-600,',
    'color: var(--atom-text-on-primary);',
  ],
  '.atom-sidebar.atom-sidebar--type-dark-sidebar [aria-current="page"]': [
    'background-color: var(--atom-palette-blue-600,',
    'color: var(--atom-text-on-primary);',
  ],
};

describe('sidebar default variant + dark type shipped defaults', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  for (const [selector, declarations] of Object.entries(RULES)) {
    it(`${selector} is styled in css/base and the bundle`, () => {
      for (const css of [surfaces, bundle]) {
        const bodies = ruleBodies(css, selector);
        expect(bodies.length, `${selector} rule missing`).toBeGreaterThan(0);
        for (const declaration of declarations) {
          expect(bodies.join('\n')).toContain(declaration);
        }
      }
    });
  }

  it('manifest still registers the dark sidebar types this guards', () => {
    const manifest = JSON.parse(read('atom.manifest.json'));
    const sidebar = manifest.components.find((c: { id: string }) => c.id === 'sidebar');
    expect(sidebar.types).toContain('dark-side');
    expect(sidebar.types).toContain('dark-sidebar');
  });
});
