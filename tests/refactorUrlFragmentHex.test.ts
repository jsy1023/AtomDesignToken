import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

const TOKENS_DOC = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
);

const tempDirs: string[] = [];
function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-url-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

// General inspection (2026-12-24): `refactor --fix` rewrote hex-shaped
// references that are not colors — href="#eaeaea" became
// href="var(--border-subtle)", a docs URL fragment #3182f6 and an SVG
// url(/sprites.svg#3182f6) lost their fragment, and the CSS id selector
// #eaeaea { ... } became var(--border-subtle) { ... } — all reported as
// a successful conversion. The suggest pass already skipped url(# /
// href="#, but the fixed-table pass had no reference guard at all.
describe('refactor hex passes skip URL fragments and id selectors', () => {
  it('does not report or rewrite anchors, URL fragments, or id selectors', () => {
    const tmp = makeTempDir();
    const tsx = path.join(tmp, 'Links.tsx');
    const tsxOriginal = [
      'export const A = () => <a href="#eaeaea">anchor</a>;',
      'export const B = () => <a href="/docs/guide#3182f6">docs</a>;',
      'export const url = "https://example.com/#3182f6";',
      'export const style = { color: "#3182f6" };',
    ].join('\n');
    fs.writeFileSync(tsx, tsxOriginal, 'utf-8');
    const css = path.join(tmp, 'site.css');
    fs.writeFileSync(
      css,
      [
        '#eaeaea { color: #111111; }',
        '#eaeaea:hover { border-color: #eaeaea; }',
        '.box { background: url(/sprites.svg#3182f6); fill: url(#3182f6); }',
      ].join('\n') + '\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    const updatedTsx = fs.readFileSync(tsx, 'utf-8');
    // Only the real style value moves; every reference keeps its target.
    expect(updatedTsx.split('\n').slice(0, 3)).toEqual(
      tsxOriginal.split('\n').slice(0, 3),
    );
    expect(updatedTsx).toContain('color: "var(--accent-primary)"');
    expect(fs.readFileSync(css, 'utf-8')).toBe(
      [
        '#eaeaea { color: var(--text-primary); }',
        '#eaeaea:hover { border-color: var(--border-subtle); }',
        '.box { background: url(/sprites.svg#3182f6); fill: url(#3182f6); }',
      ].join('\n') + '\n',
    );
    expect(report.totalMatches).toBe(3);
  });
});
