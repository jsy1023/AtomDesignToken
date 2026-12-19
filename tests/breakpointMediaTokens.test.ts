import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';

const REPO = process.cwd();
const BASE_FILES = ['layout.css', 'buttons.css', 'forms.css', 'surfaces.css'];

function tmpProject(): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-bp-'));
  fs.mkdirSync(path.join(cwd, 'css'), { recursive: true });
  return cwd;
}

describe('breakpoint tokens drive @media queries', () => {
  it('css/base @media width conditions reference breakpoint tokens, not raw px', () => {
    for (const file of BASE_FILES) {
      const css = fs.readFileSync(path.join(REPO, 'css/base', file), 'utf-8');
      const raw = css.match(/@media[^{]*\((?:min|max)-width:\s*\d+px\)/g) ?? [];
      expect(raw, `${file} has raw @media widths: ${raw.join(', ')}`).toEqual([]);
    }
  });

  it('bundle writer substitutes breakpoint vars in @media with compiled token values', () => {
    const cwd = tmpProject();
    fs.mkdirSync(path.join(cwd, 'css/base'), { recursive: true });
    fs.writeFileSync(
      path.join(cwd, 'css/base/layout.css'),
      '@media (min-width: var(--atom-breakpoint-sm)) { .x { display: flex; } }',
    );
    const result = writeBundledCssAssets(
      cwd,
      ':root { --atom-breakpoint-sm: 700px; }',
    );
    expect(result.fullCss).toContain('@media (min-width: 700px)');
    expect(result.fullCss).not.toContain('@media (min-width: var(');
  });

  it('re-templates a preserved consumer bundle when a breakpoint token changes', () => {
    const cwd = tmpProject();
    // Consumer project: no css/base, existing bundle from init with sm=640px.
    fs.writeFileSync(
      path.join(cwd, 'css/atom-ui.css'),
      [
        ':root { --atom-breakpoint-sm: 640px; --atom-breakpoint-lg: 1024px; }',
        '',
        '/* === Universal Component Classes === */',
        '',
        '@media (min-width: 640px) { .x { display: flex; } }',
        '@media (min-width: 1024px) { .y { display: grid; } }',
        '@media (min-width: 480px) { .z { display: block; } }',
        '',
      ].join('\n'),
    );
    const result = writeBundledCssAssets(
      cwd,
      ':root { --atom-breakpoint-sm: 700px; --atom-breakpoint-lg: 1024px; }',
    );
    expect(result.fullCss).toContain('@media (min-width: 700px) { .x');
    expect(result.fullCss).toContain('@media (min-width: 1024px) { .y');
    // A width that was never a breakpoint value is left alone.
    expect(result.fullCss).toContain('@media (min-width: 480px) { .z');
  });

  it('committed bundle @media widths match SSOT breakpoint values', () => {
    const ssot = JSON.parse(
      fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'),
    );
    const values = new Set(
      Object.values(ssot.palette.breakpoint).map((t: any) => t.$value),
    );
    const bundle = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    expect(bundle).not.toMatch(/@media[^{]*var\(--atom-breakpoint/);
    const widths = [...bundle.matchAll(/@media[^{]*\((?:min|max)-width:\s*(\d+px)\)/g)].map(
      (m) => m[1],
    );
    expect(widths.length).toBeGreaterThan(0);
    for (const w of widths) expect(values.has(w), `bundle @media ${w}`).toBe(true);
  });
});
