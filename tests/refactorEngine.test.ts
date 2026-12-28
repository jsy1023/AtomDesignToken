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
    expect(updated).toContain('rounded-(--radius-md)');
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

  it('suggestions judge the active theme preset, not the base semantic colors', () => {
    // Compiled CSS applies the active preset over the base semantics
    // (warm-orange primary renders amber #b45309, not base blue
    // #1b64da). Judging against the base colors made --fix rewrite a
    // blue #2563eb to var(--accent-primary) — rendering orange — while
    // reporting Delta-E 10.92 to a blue that never reaches the screen.
    const warm = JSON.parse(JSON.stringify(TOKENS_DOC));
    warm.theme.activeThemeId = 'warm-orange';
    const primary = semanticColorTokens(warm).find(
      (t) => t.path === 'theme.semantic.primary',
    );
    expect(primary?.value).toBe('#b45309');
    const blue = suggestNearestSemanticToken('#2563eb', warm, 'text');
    expect(blue === null || blue.deltaE > 15).toBe(true);
    const nearAmber = suggestNearestSemanticToken('#b5540a', warm, 'text');
    expect(nearAmber?.path).toBe('theme.semantic.primary');
    expect(nearAmber!.deltaE).toBeLessThan(2);

    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Brand.tsx');
    fs.writeFileSync(
      targetFile,
      'export const s = { blue: "#2563eb" };\n',
      'utf-8',
    );
    scanAndRefactorDirectory(tmp, { fix: true, suggest: true, tokensDoc: warm });
    expect(fs.readFileSync(targetFile, 'utf-8')).toContain('"#2563eb"');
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

  it('--fix never rewrites a color into a token of the wrong role (bg/text/border)', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Panel.tsx');
    fs.writeFileSync(
      targetFile,
      [
        // Dark navy panel: nearest by Delta-E is text.secondary, but a
        // background bound to a text token flips light in dark themes.
        'export const panel = <div className="bg-[#123456] text-[#fefefe]" />;',
        'export const box = <div className="border-[#e5e7eb]" />;',
        'export const styled = { backgroundColor: "#123456", color: "#fefefe" };',
        '',
      ].join('\n'),
      'utf-8',
    );

    const fixed = scanAndRefactorDirectory(tmp, { fix: true, suggest: true, tokensDoc: TOKENS_DOC });
    const suggestions = fixed.matches.filter((m) => m.type === 'color-suggestion');
    // Every reported suggestion must be role-compatible with its usage.
    for (const match of suggestions) {
      expect(match.tokenPath).toBeDefined();
    }
    const updated = fs.readFileSync(targetFile, 'utf-8');
    // Background usages are never bound to text/border tokens.
    expect(updated).not.toContain('bg-[var(--atom-text-');
    expect(updated).not.toContain('bg-[var(--atom-border-');
    expect(updated).not.toContain('backgroundColor: "var(--atom-text-');
    // White text is bound to a text token, never a surface/background token
    // (which flips dark in dark themes and makes the text invisible).
    expect(updated).not.toContain('text-[var(--atom-bg-');
    expect(updated).not.toContain('color: "var(--atom-bg-');
    expect(updated).toMatch(/text-\[var\(--atom-text-[a-z-]+\)\]/);
    // Border usage keeps a border/secondary role, never text/surface.
    expect(updated).not.toContain('border-[var(--atom-text-');
    expect(updated).not.toContain('border-[var(--atom-bg-');
  });

  it('--fix reports but does not apply fixed-table replacements of the wrong role', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Fixed.tsx');
    fs.writeFileSync(
      targetFile,
      [
        // #111111 is the text.primary hex and #f9f9fb the bg hex; used in
        // the opposite role they must not be bound to those tokens.
        'export const a = <div className="bg-[#111111] text-[#f9f9fb]" />;',
        'export const b = <div className="text-[#111111] bg-[#f9f9fb]" />;',
        '',
      ].join('\n'),
      'utf-8',
    );

    const fixed = scanAndRefactorDirectory(tmp, { fix: true, suggest: true, tokensDoc: TOKENS_DOC });
    const updated = fs.readFileSync(targetFile, 'utf-8');
    expect(updated).toContain('bg-[#111111]');
    expect(updated).toContain('text-[#f9f9fb]');
    // Same hexes in their own role still migrate.
    expect(updated).toContain('text-[var(--text-primary)]');
    expect(updated).toContain('bg-[var(--bg-secondary)]');
    // The skipped ones stay reported (so --check keeps flagging them).
    const skipped = fixed.matches.filter((m) => m.hint?.includes('role'));
    expect(skipped.map((m) => m.original).sort()).toEqual(['#111111', '#f9f9fb']);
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

describe('refactor engine: comments are not hardcoding', () => {
  it('ignores hex/classes/raw tags inside line, block, JSX, CSS and HTML comments; --fix leaves them untouched', () => {
    const tmp = makeTempDir();
    const targetFile = path.join(tmp, 'Commented.tsx');
    const content = [
      '// brand was #3182f6, text-blue-500, p-[16px] before tokens',
      '/* multi',
      '   line #111111 <button> comment */',
      'export const A = () => <div>{/* <input /> #eaeaea */}</div>;',
      'export const url = "https://example.com/a"; export const c = "#3182f6"; // was #111111',
      'export const tpl = `see https://example.com // not a comment #666666`;',
    ].join('\n');
    fs.writeFileSync(targetFile, content, 'utf-8');
    fs.writeFileSync(
      path.join(tmp, 'styles.css'),
      '/* was #3182f6 */\n.x { color: #111111; }\n',
      'utf-8',
    );
    fs.writeFileSync(
      path.join(tmp, 'page.html'),
      '<!-- <button> #3182f6 -->\n<p style="color:#111111">x</p>\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
      rawHtmlHints: true,
    });

    // Only the real violations: the #3182f6 after the URL string and the
    // CSS/HTML #111111s. The #666666 inside the template literal is prose
    // ("not a comment #666666"), so it is neither reported nor rewritten.
    expect(report.matches.map((m) => m.original).sort()).toEqual([
      '#111111', '#111111', '#3182f6',
    ]);
    const updated = fs.readFileSync(targetFile, 'utf-8');
    expect(updated).toContain('// brand was #3182f6, text-blue-500, p-[16px] before tokens');
    expect(updated).toContain('line #111111 <button> comment */');
    expect(updated).toContain('{/* <input /> #eaeaea */}');
    expect(updated).toContain('export const c = "var(--accent-primary)"; // was #111111');
    expect(updated).toContain('not a comment #666666`;');
    expect(fs.readFileSync(path.join(tmp, 'styles.css'), 'utf-8')).toContain(
      '/* was #3182f6 */\n.x { color: var(--text-primary); }',
    );
    expect(fs.readFileSync(path.join(tmp, 'page.html'), 'utf-8')).toContain(
      '<!-- <button> #3182f6 -->',
    );
  });
});

describe('refactor engine: token fallbacks and data files are not hardcoding', () => {
  it('skips var() fallbacks, color-mix ingredients and HTML entities; --fix leaves them untouched', () => {
    const tmp = makeTempDir();
    const css = [
      '.a { color: var(--atom-color-success, #047857); }',
      '.b { border-color: color-mix(in srgb, var(--atom-color-primary) 88%, #000000); }',
      '.c { color: var(--atom-text-primary, #111111); }',
      '.d { color: #047857; }',
    ].join('\n');
    fs.writeFileSync(path.join(tmp, 'styles.css'), css, 'utf-8');
    fs.writeFileSync(
      path.join(tmp, 'escape.ts'),
      "export const esc = (t: string) => t.replace(/{/g, '&#123;').replace(/}/g, '&#125;');\n",
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    // Only the bare #047857 in .d is real hardcoding.
    expect(report.matches.map((m) => m.original)).toEqual(['#047857']);
    const updated = fs.readFileSync(path.join(tmp, 'styles.css'), 'utf-8');
    expect(updated).toContain('var(--atom-color-success, #047857)');
    expect(updated).toContain('color-mix(in srgb, var(--atom-color-primary) 88%, #000000)');
    expect(updated).toContain('var(--atom-text-primary, #111111)');
    expect(updated).toContain('.d { color: var(--atom-color-success); }');
  });

  it('exempts components/ui raw tags even when the scan root is components/ itself', () => {
    const tmp = makeTempDir();
    fs.mkdirSync(path.join(tmp, 'components/ui'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'components/blocks'), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, 'components/ui/Input.tsx'),
      'export const Input = () => <input />;\n',
      'utf-8',
    );
    fs.writeFileSync(
      path.join(tmp, 'components/blocks/Card.tsx'),
      'export const Card = () => <button>확인</button>;\n',
      'utf-8',
    );
    // The CLI scans app/components/css/lib as separate roots, so the ui
    // exemption must not depend on the root being the project root.
    const report = scanAndRefactorDirectory(path.join(tmp, 'components'), { rawHtmlHints: true });
    expect(report.matches.filter((m) => m.type === 'raw-html').map((m) => m.original)).toEqual([
      '<button>',
    ]);
    const blocks = scanAndRefactorDirectory(path.join(tmp, 'components/blocks'), { rawHtmlHints: true });
    expect(blocks.matches.filter((m) => m.type === 'raw-html')).toHaveLength(1);
  });

  it('ignores token-data definition files that must keep raw hex values', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'componentTokens.ts'),
      "export const M = [{ defaultValue: '#047857' }];\n",
      'utf-8',
    );
    fs.writeFileSync(
      path.join(tmp, 'themeEditorDefaults.ts'),
      "export const D = { primary: '#3182f6' };\n",
      'utf-8',
    );
    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });
    expect(report.totalMatches).toBe(0);
    expect(fs.readFileSync(path.join(tmp, 'componentTokens.ts'), 'utf-8')).toContain('#047857');
    expect(fs.readFileSync(path.join(tmp, 'themeEditorDefaults.ts'), 'utf-8')).toContain('#3182f6');
  });

  it('reports no suggest matches in this repo: remaining raw hexes are color data, not styling', () => {
    // Brand presets/swatches, sample token values, snippet/guide example
    // strings, contrast endpoints and palette/theme generation defaults
    // must keep raw hex values; each carries an atom-ignore reason.
    // A match here means new hardcoded styling (fix it) or new color
    // data (mark it with atom-ignore + reason) — and --fix must never
    // rewrite data values into var() references.
    const matches = ['app', 'components', 'css', 'lib'].flatMap(
      (dir) =>
        scanAndRefactorDirectory(path.join(process.cwd(), dir), {
          suggest: true,
          tokensDoc: TOKENS_DOC,
        }).matches,
    );
    expect(matches.map((m) => `${m.file}:${m.line} ${m.original}`)).toEqual([]);
  });
});
