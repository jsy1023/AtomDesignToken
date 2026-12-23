import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// 2026-12-19 general inspection: refactor --suggest residual 70 items.
// Real items among the data/algorithm noise:
// 1. Alert solid type hardcodes '#ffffff' text/icon on the tone fill —
//    every other solid surface uses var(--atom-text-on-primary), so a
//    theme with a light on-primary color leaves Alert unreadable.
// 2. ThemeEditorProvider duplicates the dark surface palette hex block
//    twice inline instead of reading it from themeEditorDefaults (the
//    token-data file that already owns DEFAULT_THEME_CONFIG).
// 3. FileExplorerBlock's sample file content is a template string that
//    *displays* a <button> snippet; the raw-html hint reports it as if
//    the block rendered a raw button.

const tempDirs: string[] = [];
function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-suggest-real-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('suggest residual real items', () => {
  it('does not report raw tags inside string/template sample content, still reports real JSX', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'Sample.tsx'),
      [
        "const snippet = `export const B = () => <button className=\"x\">hi</button>;`;",
        "const label = '<input type=\"text\" />';",
        'export const Real = () => <button type="button">real</button>;',
        '',
      ].join('\n'),
      'utf-8',
    );
    const report = scanAndRefactorDirectory(tmp, { rawHtmlHints: true });
    const raw = report.matches.filter((m) => m.type === 'raw-html');
    expect(raw).toHaveLength(1);
    expect(raw[0].line).toBe(3);
  });

  it('Alert solid foreground uses per-fill on-* tokens, not fixed white', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Alert.tsx'), 'utf-8');
    expect(src).not.toContain("'#ffffff'");
    // Solid fills are tone-colored, so each tone carries its own on-fill
    // text token (a light success/warning fill needs dark text even when
    // on-primary is white).
    for (const tone of ['info', 'success', 'warning', 'danger']) {
      expect(src).toContain(`var(--atom-text-on-${tone})`);
    }
  });

  it('dark surface palette lives once in themeEditorDefaults', () => {
    const provider = fs.readFileSync(
      path.join(process.cwd(), 'components/editor/ThemeEditorProvider.tsx'),
      'utf-8',
    );
    expect(provider).not.toMatch(/#(0a0a0a|141414|ededed|a0a0a0|71717a|222222|333333)/);
    expect(provider).toContain('DARK_SURFACE_COLORS');
    const defaults = fs.readFileSync(
      path.join(process.cwd(), 'lib/data/themeEditorDefaults.ts'),
      'utf-8',
    );
    expect(defaults).toContain('export const DARK_SURFACE_COLORS');
    expect(defaults).toContain("bgPrimary: '#0a0a0a'");
    expect(defaults).toContain("borderStrong: '#333333'");
  });
});
