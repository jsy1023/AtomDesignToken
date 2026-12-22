import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// SSOT radius scale (tokens/tokens.json palette.radius):
// none 0 / xs 2 / sm 4 / md 8 / lg 12 / xl 16 / 2xl 24 / full 9999.
// The refactor table mapped 6px->--radius (md, 8px), 8px->--radius-lg
// (12px), 12px->--radius-xl (16px), 16px->--radius-2xl (24px), so
// --fix silently enlarged every migrated corner, and exact-scale
// 0/2/24px plus directional rounded-t-[…]/rounded-tl-[…] survived
// --fix and passed --check with 0 patterns.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-radius-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor radius mapping', () => {
  it('rewrites exact-scale arbitrary radius to the same-size token, incl. directional', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const cls = "rounded-[0px] rounded-[2px] rounded-[4px] rounded-[8px] '
        + 'rounded-[12px] rounded-[16px] rounded-[24px] rounded-[9999px] '
        + 'rounded-t-[8px] rounded-b-[12px] rounded-tl-[16px] rounded-br-[4px] '
        + 'rounded-s-[8px] rounded-ee-[24px] rounded-[6px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(report.totalMatches).toBe(14);
    for (const expected of [
      'rounded-(--radius-none)', 'rounded-(--radius-xs)', 'rounded-(--radius-sm)',
      'rounded-(--radius-md)', 'rounded-(--radius-lg)', 'rounded-(--radius-xl)',
      'rounded-(--radius-2xl)', 'rounded-(--radius-full)',
      'rounded-t-(--radius-md)', 'rounded-b-(--radius-lg)',
      'rounded-tl-(--radius-xl)', 'rounded-br-(--radius-sm)',
      'rounded-s-(--radius-md)', 'rounded-ee-(--radius-2xl)',
    ]) {
      expect(updated).toContain(expected);
    }
    // 6px is off-scale (no token); it stays for a human call instead of
    // being silently enlarged to the 8px md token.
    expect(updated).toContain('rounded-[6px]');
  });

  it('reports directional radius in a dry run so --check cannot pass over it', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'page.tsx'),
      'export const cls = "rounded-t-[8px] rounded-[24px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: false });

    expect(report.matches.map((m) => m.original).sort()).toEqual([
      'rounded-[24px]', 'rounded-t-[8px]',
    ]);
  });
});
