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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-prose-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

// General inspection (2026-12-23): `refactor --fix` rewrote a hex color
// mentioned in user-visible copy — `export const label = "배경 #2563eb 사용"`
// became "배경 var(--accent-primary) 사용" — because the hex passes only
// mask comments, not prose. A hex named in a sentence (copy string or JSX
// text) is not a hardcoded style; only style contexts (exact value,
// border shorthand, arbitrary class, CSS declaration, gradient stop) are.
describe('refactor hex passes skip prose mentions', () => {
  it('does not report or rewrite hex colors inside copy strings and JSX text', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Copy.tsx');
    const original = [
      'export const label = "배경 #2563eb 사용";',
      'export const brand = "#3182f6 is our brand color";',
      'export const Note = () => <p>브랜드 색상은 #2563eb 입니다</p>;',
    ].join('\n');
    fs.writeFileSync(file, original, 'utf-8');

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    expect(report.totalMatches).toBe(0);
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
  });

  it('does not rewrite colon-labelled or parenthesised prose mentions', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Copy.tsx');
    const original = [
      'export const a = "브랜드 색상: #2563eb";',
      'export const b = "Brand color: #2563eb";',
      'export const Note = () => <p>브랜드 색상: #2563eb</p>;',
      'export const c = "브랜드 (#2563eb) 사용";',
      'export const d = { color: "#2563eb" };',
    ].join('\n');
    fs.writeFileSync(file, original, 'utf-8');
    const css = path.join(tmp, 'styles.css');
    fs.writeFileSync(
      css,
      '.box { color: #2563eb; border-color: #2563eb; --brand: #2563eb; }\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    const updated = fs.readFileSync(file, 'utf-8');
    // Only the real style value (d) is rewritten; the copy lines keep
    // naming the hex they talk about.
    expect(updated.split('\n').slice(0, 4)).toEqual(original.split('\n').slice(0, 4));
    expect(updated).toContain('color: "var(--accent-primary)"');
    expect(fs.readFileSync(css, 'utf-8')).not.toContain('#2563eb');
    expect(report.totalMatches).toBe(4);
  });

  it('does not rewrite a bare hex shown as display copy', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Swatch.tsx');
    const original = [
      'export const Swatch = () => <span title="#2563eb" aria-label="#2563eb">#2563eb</span>;',
      'export const Field = () => <input placeholder="#2563eb" defaultValue="#2563eb" />;',
      'export const style = { color: "#2563eb" };',
    ].join('\n');
    fs.writeFileSync(file, original, 'utf-8');
    const css = path.join(tmp, 'styles.css');
    fs.writeFileSync(
      css,
      '.swatch::after { content: "#2563eb"; color: #2563eb; }\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    const updated = fs.readFileSync(file, 'utf-8');
    // The hex a swatch label / tooltip / placeholder displays is copy,
    // not a style: only the color-input value and the style object move.
    expect(updated).toContain('title="#2563eb" aria-label="#2563eb">#2563eb</span>');
    expect(updated).toContain('placeholder="#2563eb"');
    expect(updated).toContain('defaultValue="var(--accent-primary)"');
    expect(updated).toContain('color: "var(--accent-primary)"');
    expect(fs.readFileSync(css, 'utf-8')).toBe(
      '.swatch::after { content: "#2563eb"; color: var(--accent-primary); }\n',
    );
    expect(report.totalMatches).toBe(3);
  });

  it('still rewrites hex colors in style contexts', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Styles.tsx');
    fs.writeFileSync(
      file,
      [
        'export const a = { background: "#2563eb", border: "1px solid #2563eb" };',
        'export const cls = "bg-[#2563eb]";',
        'export const grad = "linear-gradient(#2563eb, #1d4ed8)";',
      ].join('\n'),
      'utf-8',
    );
    const css = path.join(tmp, 'styles.css');
    fs.writeFileSync(css, '.box { color: #2563eb; }\n', 'utf-8');

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    expect(report.totalMatches).toBeGreaterThanOrEqual(5);
    const updated = fs.readFileSync(file, 'utf-8');
    expect(updated).not.toContain('#2563eb');
    expect(updated).toContain('var(--accent-primary)');
    expect(fs.readFileSync(css, 'utf-8')).not.toContain('#2563eb');
  });
});
