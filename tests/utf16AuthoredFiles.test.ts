import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { ensureLocalCssLinked } from '../src/cssLinker';
import { ensureUiBarrelExport } from '../lib/services/componentScaffold';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

/**
 * Encoding class audit (2026-12-27, after JSON + AI instructions): the
 * remaining authored-file write-back surfaces still read UTF-8. A
 * globals.css saved by PowerShell 5.1 (UTF-16LE default) was rewritten
 * by init/doctor --fix as NUL/replacement garbage while the linker
 * reported it updated; the ui barrel index and refactor --fix rewrites
 * had the same hole, and refactor/slop scans saw NUL text and passed
 * clean. Reads now decode by BOM; writes normalize to UTF-8 with the
 * hand-written content preserved, and an already-linked UTF-16 file is
 * left byte-identical.
 */
const dirs: string[] = [];
const utf16le = (text: string) =>
  Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-utf16-authored-'));
  dirs.push(dir);
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('UTF-16 authored files', () => {
  it('css linker preserves hand-written UTF-16 globals.css instead of corrupting it', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --x: 1; }\n');
    fs.writeFileSync(
      path.join(dir, 'app', 'globals.css'),
      utf16le('/* 내 스타일 */\nbody { color: red; }\n'),
    );
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    const bytes = fs.readFileSync(path.join(dir, 'app', 'globals.css'));
    expect(bytes.includes(0)).toBe(false);
    const text = bytes.toString('utf-8');
    expect(text).toContain('@import "../css/atom-ui.css";');
    expect(text).toContain('/* 내 스타일 */');
    expect(text).toContain('body { color: red; }');
  });

  it('an already-linked UTF-16 globals.css is recognized and left untouched', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --x: 1; }\n');
    const original = utf16le('@import "../css/atom-ui.css";\nbody { margin: 0; }\n');
    fs.writeFileSync(path.join(dir, 'app', 'globals.css'), original);
    const result = ensureLocalCssLinked(dir);
    expect(result.alreadyLinkedFiles).toEqual(['app/globals.css']);
    expect(result.updatedFiles).toEqual([]);
    expect(fs.readFileSync(path.join(dir, 'app', 'globals.css'))).toEqual(original);
  });

  it('barrel export append preserves UTF-16 index.ts content', () => {
    const dir = tmp();
    const uiDir = path.join(dir, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    fs.writeFileSync(
      path.join(uiDir, 'index.ts'),
      utf16le("// 내 배럴\nexport * from './Button';\n"),
    );
    expect(ensureUiBarrelExport(uiDir, 'Button')).toBe(false);
    expect(ensureUiBarrelExport(uiDir, 'RatingChip')).toBe(true);
    const bytes = fs.readFileSync(path.join(uiDir, 'index.ts'));
    expect(bytes.includes(0)).toBe(false);
    const text = bytes.toString('utf-8');
    expect(text).toContain('// 내 배럴');
    expect(text).toContain("export * from './Button';");
    expect(text).toContain("export * from './RatingChip';");
  });

  it('refactor scan sees UTF-16 source instead of passing it clean', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'app', 'page.tsx'),
      utf16le('// 내 화면\nexport const Page = () => <div className="p-[16px] text-blue-500" />;\n'),
    );
    const report = scanAndRefactorDirectory(dir, { fix: true });
    expect(report.scannedFiles).toBe(1);
    expect(report.totalMatches).toBeGreaterThan(0);
    const bytes = fs.readFileSync(path.join(dir, 'app', 'page.tsx'));
    expect(bytes.includes(0)).toBe(false);
    expect(bytes.toString('utf-8')).toContain('// 내 화면');
  });
});
