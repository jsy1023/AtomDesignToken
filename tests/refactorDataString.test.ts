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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-data-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

// Inspection (2026-12-28): `refactor --fix` rewrote non-style string
// data — `{id:'#1b64da', label:'p-[16px] 안내', name:'text-blue-500'}`
// had its id, copy, and name silently tokenized with ok:true, because
// only hex matches had a prose guard and it did not know data keys.
// A value stored under a data/copy key (id, label, name, title, …) or
// sitting in a Korean copy string is data being shown/stored, not a
// style being applied; className/style/color contexts still migrate.
describe('refactor passes skip data/copy string values', () => {
  it('does not report or rewrite values under data keys or in Korean copy', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Other.tsx');
    const original = [
      "export const x={id:'#1b64da',label:'p-[16px] 안내',name:'text-blue-500',description:'var(--atom-palette-blue-600) 설명',key:'rounded-[8px]'};",
      'export const z=<div title="p-[16px] 안내" data-id="#1b64da" />;',
      "export const note='여백은 p-[16px] 입니다';",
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

  it('still rewrites the same values in style contexts', () => {
    const tmp = makeTempDir();
    const file = path.join(tmp, 'Styles.tsx');
    fs.writeFileSync(
      file,
      [
        "export const y={color:'#1b64da',className:'p-[16px] text-blue-500'};",
        'export const z=<div className="p-[16px] rounded-[8px]" data-color="#1b64da" />;',
        "export const swatch={background:'var(--atom-palette-blue-600)'};",
      ].join('\n'),
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, {
      fix: true,
      suggest: true,
      tokensDoc: TOKENS_DOC,
    });

    const updated = fs.readFileSync(file, 'utf-8');
    expect(updated).not.toContain('#1b64da');
    expect(updated).not.toContain('p-[16px]');
    expect(updated).not.toContain('text-blue-500');
    expect(updated).not.toContain('rounded-[8px]');
    expect(updated).not.toContain('var(--atom-palette-blue-600)');
    expect(report.totalMatches).toBeGreaterThanOrEqual(6);
  });
});
