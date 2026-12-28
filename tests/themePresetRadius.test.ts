import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// Installed components read var(--atom-radius-md) (251 usages), not the
// bare --radius alias. A preset borderRadius that only overrides
// --radius leaves the prototype at the base 8px while the Figma
// variables export reports the preset radius for --atom-radius-md —
// the approved prototype and the imported Figma variables disagree
// silently after a theme swap.
describe('theme preset borderRadius reaches --atom-radius-md', () => {
  it.each(['warm-orange', 'dark-cyber', 'midnight-black'])(
    '%s: compiled CSS and Figma export agree on radius-md',
    (presetId) => {
      const doc = JSON.parse(JSON.stringify(ssot));
      doc.theme.activeThemeId = presetId;
      const expected = exportFigmaVariables(doc).tokens['--atom-radius-md'].$value;
      expect(expected).toMatch(/^\d+px$/);

      const css = compileTokensToCss(doc);
      const root = css.split('[data-atom-theme')[0];
      // Last declaration in :root wins (active preset overlay).
      const decls = [...root.matchAll(/--atom-radius-md:\s*([^;]+);/g)].map((m) => m[1].trim());
      // A reference borderRadius compiles to var(--atom-radius-lg) etc.;
      // resolve one hop against the :root declarations.
      const resolve = (v: string) => {
        const ref = v.match(/^var\((--[\w-]+)\)$/)?.[1];
        if (!ref) return v;
        const all = [...root.matchAll(new RegExp(`${ref}:\\s*([^;]+);`, 'g'))].map((m) => m[1].trim());
        return all[all.length - 1];
      };
      expect(resolve(decls[decls.length - 1])).toBe(expected);
      // The scoped preset block carries it too, for data-atom-theme swaps.
      const block = css.split(`[data-atom-theme="${presetId}"]`)[1]?.split('}')[0] ?? '';
      expect(block).toContain('--atom-radius-md:');
    },
  );
});

// A preset whose borderRadius aliases palette.radius.md compiles the
// radius reference to var(--atom-radius-md) itself: emitting that as
// the --atom-radius-md override is a self-reference, which CSS treats
// as invalid at computed-value time — every component radius in the
// 40 such presets silently unsets instead of rendering 8px.
describe('md-alias preset radius is not a self-reference', () => {
  it('claude: no --atom-radius-md self-reference anywhere, value stays 8px', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'claude';
    const css = compileTokensToCss(doc);
    expect(css).not.toContain('--atom-radius-md: var(--atom-radius-md)');
    const root = css.split('[data-atom-theme')[0];
    const decls = [...root.matchAll(/--atom-radius-md:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(decls[decls.length - 1]).toBe('8px');
    expect(exportFigmaVariables(doc).tokens['--atom-radius-md'].$value).toBe('8px');
  });
});

// 74 of 82 presets carry a fontFamily (claude: Copernicus serif), but
// the preset CSS vars never emitted it and the Figma export never
// overlaid it: theme --set reported success while the prototype and
// the Figma variables both stayed on the base Spoqa sans.
describe('theme preset fontFamily reaches CSS and Figma export', () => {
  it('claude: --atom-font-sans/--font-sans and Figma variable carry the preset font', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'claude';
    const css = compileTokensToCss(doc);
    const root = css.split('[data-atom-theme')[0];
    const decls = [...root.matchAll(/--atom-font-sans:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(decls[decls.length - 1]).toContain('Copernicus');
    const block = css.split('[data-atom-theme="claude"]')[1]?.split('}')[0] ?? '';
    expect(block).toContain('--atom-font-sans: Copernicus');
    expect(block).toContain('--font-sans: Copernicus');
    expect(exportFigmaVariables(doc).tokens['--atom-font-sans'].$value).toContain('Copernicus');
  });

  it('preset without fontFamily leaves the base font untouched', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'warm-orange';
    const css = compileTokensToCss(doc);
    const block = css.split('[data-atom-theme="warm-orange"]')[1]?.split('}')[0] ?? '';
    expect(block).not.toContain('--atom-font-sans');
  });
});
