import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import {
  deltaE,
  hexToLab,
  scanAndRefactorDirectory,
  semanticColorTokens,
  suggestNearestSemanticToken,
} from '../src/refactorEngine';

const TOKENS_DOC = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
);

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('scanAndRefactorDirectory', () => {
  it('detects hardcoded styles and direct palette references in dry-run without modifying files', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'SampleCard.tsx');
    const originalContent = [
      'export function SampleCard() {',
      '  return (',
      '    <div className="p-[16px] rounded-[8px] bg-gray-100 text-blue-500" style={{ color: "#3182f6", background: "var(--atom-palette-white)" }}>',
      '      Hello',
      '    </div>',
      '  );',
      '}',
    ].join('\n');

    fs.writeFileSync(targetFile, originalContent, 'utf-8');

    const report = scanAndRefactorDirectory(tmp, { fix: false });

    expect(report.scannedFiles).toBe(1);
    expect(report.fixedFiles).toBe(0);
    expect(report.totalMatches).toBeGreaterThanOrEqual(5);
    expect(fs.readFileSync(targetFile, 'utf-8')).toBe(originalContent);
  });

  it('replaces hardcoded values and direct palette variables when fix is true', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'DemoButton.tsx');
    const originalContent = [
      'export const style = { color: "#3182f6", bg: "var(--atom-palette-white)", border: "var(--atom-palette-gray-200)" };',
      'export const cls = "p-[16px] rounded-[8px] text-blue-500 bg-gray-100";',
    ].join('\n');

    fs.writeFileSync(targetFile, originalContent, 'utf-8');

    const report = scanAndRefactorDirectory(tmp, { fix: true });

    expect(report.fixedFiles).toBe(1);
    const updated = fs.readFileSync(targetFile, 'utf-8');
    expect(updated).toContain('var(--accent-primary)');
    expect(updated).toContain('var(--bg-primary)');
    expect(updated).toContain('var(--border-subtle)');
    expect(updated).toContain('p-(--space-4)');
    expect(updated).toContain('rounded-(--radius-lg)');
    expect(updated).toContain('text-(--accent-primary)');
    expect(updated).toContain('bg-(--bg-secondary)');
  });

  it('ignores token definition files and node_modules', () => {
    const tmp = makeTempDir();
    const nmDir = path.join(tmp, 'node_modules');
    fs.mkdirSync(nmDir, { recursive: true });
    fs.writeFileSync(path.join(nmDir, 'lib.tsx'), 'const c = "#3182f6";', 'utf-8');
    fs.writeFileSync(path.join(tmp, 'atom-ui.css'), ':root { --x: #3182f6; }', 'utf-8');
    fs.writeFileSync(path.join(tmp, 'tokens.json'), '{ "x": "#3182f6" }', 'utf-8');

    const report = scanAndRefactorDirectory(tmp, { fix: true });

    expect(report.scannedFiles).toBe(0);
    expect(report.totalMatches).toBe(0);
  });

  it('respects atom-ignore, atom-ignore-next-line, and atom-ignore-start/end blocks', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'DocsExample.tsx');
    const originalContent = [
      'const ignoredInline = "#3182f6"; // atom-ignore',
      '// atom-ignore-next-line',
      'const ignoredNextLine = "text-blue-500";',
      '/* atom-ignore-start */',
      'const blockSnippet = "bg-[#3182f6] p-[16px]";',
      '/* atom-ignore-end */',
      'const activeViolation = "p-[16px]";',
    ].join('\n');

    fs.writeFileSync(targetFile, originalContent, 'utf-8');

    const report = scanAndRefactorDirectory(tmp, { fix: true });

    expect(report.totalMatches).toBe(1);
    expect(report.matches[0].original).toBe('p-[16px]');
    expect(report.fixedFiles).toBe(1);

    const updated = fs.readFileSync(targetFile, 'utf-8');
    expect(updated).toContain('const ignoredInline = "#3182f6"; // atom-ignore');
    expect(updated).toContain('const ignoredNextLine = "text-blue-500";');
    expect(updated).toContain('const blockSnippet = "bg-[#3182f6] p-[16px]";');
    expect(updated).toContain('const activeViolation = "p-(--space-4)";');
  });
});

describe('refactor engine v2: Delta-E semantic suggestions', () => {
  it('hexToLab/deltaE match known CIE Lab distances', () => {
    expect(hexToLab('#ffffff')!.l).toBeCloseTo(100, 0);
    expect(hexToLab('#000000')!.l).toBeCloseTo(0, 0);
    expect(deltaE('#000000', '#ffffff')).toBeCloseTo(100, 0);
    expect(deltaE('#1b64da', '#1b64da')).toBe(0);
    expect(deltaE('#fff', '#ffffff')).toBeCloseTo(0, 5);
    expect(deltaE('not-a-color', '#ffffff')).toBeNull();
    expect(hexToLab('#12345678')).toBeNull(); // non-opaque alpha: no suggestion
  });

  it('semanticColorTokens resolves palette refs from tokens.json', () => {
    const tokens = semanticColorTokens(TOKENS_DOC);
    const primary = tokens.find((t) => t.path === 'theme.semantic.primary');
    expect(primary?.cssVar).toBe('--accent-primary');
    expect(primary?.value).toMatch(/^#[0-9a-f]{6}$/);
    expect(tokens.map((t) => t.path)).toContain('theme.semantic.text.primary');
    expect(semanticColorTokens(null)).toEqual([]);
    expect(semanticColorTokens({ theme: {} })).toEqual([]);
  });

  it('suggestNearestSemanticToken picks the Delta-E nearest semantic token', () => {
    const nearPrimary = suggestNearestSemanticToken('#1c64db', TOKENS_DOC);
    expect(nearPrimary?.path).toBe('theme.semantic.primary');
    expect(nearPrimary?.replacement).toBe('var(--accent-primary)');
    expect(nearPrimary!.deltaE).toBeLessThan(2);

    // White resolves to surface first, not text inverse (tie-break order).
    expect(suggestNearestSemanticToken('#fefefe', TOKENS_DOC)?.path).toBe(
      'theme.semantic.surface.primary',
    );
    expect(suggestNearestSemanticToken('#0e172b', TOKENS_DOC)?.path).toBe(
      'theme.semantic.text.primary',
    );
    const far = suggestNearestSemanticToken('#ff00ff', TOKENS_DOC);
    expect(far).not.toBeNull();
    expect(far!.deltaE).toBeGreaterThan(15);
    expect(suggestNearestSemanticToken('blue', TOKENS_DOC)).toBeNull();
  });

  it('--suggest reports arbitrary hex with Delta-E; --fix rewrites only close matches', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Brand.tsx');
    fs.writeFileSync(
      targetFile,
      'export const s = { near: "#1c64db", far: "#ff00ff", fixed: "#3182f6" };\n',
      'utf-8',
    );

    const suggested = scanAndRefactorDirectory(tmp, { suggest: true, tokensDoc: TOKENS_DOC });
    const suggestions = suggested.matches.filter((m) => m.type === 'color-suggestion');
    expect(suggestions.map((m) => m.original)).toEqual(['#1c64db', '#ff00ff']);
    // Fixed-table hex is reported once (as color), never double-suggested.
    expect(suggested.matches.filter((m) => m.original === '#3182f6')).toHaveLength(1);
    expect(fs.readFileSync(targetFile, 'utf-8')).toContain('#1c64db');

    const fixed = scanAndRefactorDirectory(tmp, { fix: true, suggest: true, tokensDoc: TOKENS_DOC });
    expect(fixed.fixedFiles).toBe(1);
    const updated = fs.readFileSync(targetFile, 'utf-8');
    expect(updated).toContain('near: "var(--accent-primary)"');
    expect(updated).toContain('far: "#ff00ff"'); // too far: reported, not recolored
    expect(updated).toContain('fixed: "var(--accent-primary)"');
  });

  it('suggestions skip url(#id), href anchors and CSS id selectors', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'Refs.tsx'),
      'export const r = <a href="#decade"><svg fill="url(#abcdef)" /></a>;\n',
      'utf-8',
    );
    fs.writeFileSync(path.join(tmp, 'ids.css'), '#decade { color: var(--text-primary); }\n', 'utf-8');
    const report = scanAndRefactorDirectory(tmp, { suggest: true, tokensDoc: TOKENS_DOC });
    expect(report.matches.filter((m) => m.type === 'color-suggestion')).toEqual([]);
  });

  it('default scan (no suggest) keeps fixed-table semantics for --check', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(path.join(tmp, 'A.tsx'), 'export const c = "#1c64db";\n', 'utf-8');
    const report = scanAndRefactorDirectory(tmp, { fix: false });
    expect(report.totalMatches).toBe(0);
  });
});

describe('refactor engine v2: raw HTML migration hints', () => {
  it('reports raw tags with @/components/ui hints and never auto-fixes them', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Form.tsx');
    const content = [
      'export const Form = () => (',
      '  <form><input /><select></select><textarea /><table></table><button>확인</button></form>',
      ');',
    ].join('\n');
    fs.writeFileSync(targetFile, content, 'utf-8');

    const report = scanAndRefactorDirectory(tmp, { fix: true, rawHtmlHints: true });
    const raw = report.matches.filter((m) => m.type === 'raw-html');
    expect(raw.map((m) => m.original)).toEqual([
      '<input>', '<select>', '<textarea>', '<table>', '<button>',
    ]);
    expect(raw.find((m) => m.original === '<button>')?.replacement).toBe('<Button>');
    expect(raw.find((m) => m.original === '<button>')?.hint).toContain(
      "from '@/components/ui' (npx atomsystem add button)",
    );
    expect(raw.find((m) => m.original === '<select>')?.hint).toContain('NativeSelect');
    expect(fs.readFileSync(targetFile, 'utf-8')).toBe(content);
  });

  it('exempts components/ui itself and respects atom-ignore', () => {
    const tmp = makeTempDir();
    fs.mkdirSync(path.join(tmp, 'components/ui'), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, 'components/ui/Button.tsx'),
      'export const Button = () => <button type="button" />;\n',
      'utf-8',
    );
    fs.writeFileSync(
      path.join(tmp, 'Page.tsx'),
      'export const P = () => <button>확인</button>; // atom-ignore\n',
      'utf-8',
    );
    const report = scanAndRefactorDirectory(tmp, { rawHtmlHints: true });
    expect(report.matches.filter((m) => m.type === 'raw-html')).toEqual([]);
  });
});
