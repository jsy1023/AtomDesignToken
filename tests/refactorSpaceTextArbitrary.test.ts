import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// SSOT scales: spacing 1=4/1.5=6/2=8/2.5=10/3=12/3.5=14/4=16/5=20/
// 6=24/8=32/10=40/12=48/16=64px; typography size xs=12/sm=14/base=16/
// lg=18/xl=20/2xl=24/3xl=30/4xl=36px. The spacing rule only knew
// p/m/gap prefixes and whole steps, so space-x-[16px], logical
// ps-/me-[…] and half steps p-[6px] survived --fix and passed
// --check; text-[14px] had no rule at all, so arbitrary font sizes
// passed the CI gate untouched.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-space-text-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor space-x/y and text arbitrary pixels', () => {
  it('rewrites space/logical/half-step spacing and text sizes to same-size tokens', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const cls = "space-x-[16px] space-y-[8px] ps-[12px] pe-[4px] '
        + 'ms-[20px] me-[24px] indent-[16px] p-[6px] gap-[10px] mt-[14px] '
        + 'text-[12px] text-[14px] text-[16px] text-[18px] text-[20px] '
        + 'text-[24px] text-[30px] text-[36px] text-[13px] w-[14px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(report.totalMatches).toBe(18);
    for (const expected of [
      'space-x-(--space-4)', 'space-y-(--space-2)',
      'ps-(--space-3)', 'pe-(--space-1)', 'ms-(--space-5)', 'me-(--space-6)',
      'indent-(--space-4)',
      'p-(--atom-space-1-5)', 'gap-(--atom-space-2-5)', 'mt-(--atom-space-3-5)',
      'text-[length:var(--atom-typography-xs)]',
      'text-[length:var(--atom-typography-sm)]',
      'text-[length:var(--atom-typography-base)]',
      'text-[length:var(--atom-typography-lg)]',
      'text-[length:var(--atom-typography-xl)]',
      'text-[length:var(--atom-typography-2xl)]',
      'text-[length:var(--atom-typography-3xl)]',
      'text-[length:var(--atom-typography-4xl)]',
    ]) {
      expect(updated).toContain(expected);
    }
    // Off-scale 13px and width stay for a human call.
    expect(updated).toContain('text-[13px]');
    expect(updated).toContain('w-[14px]');
    expect(report.matches.filter((m) => m.type === 'typography')).toHaveLength(8);
  });

  it('reports them in a dry run so --check cannot pass over them', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'page.tsx'),
      'export const cls = "space-y-[16px] text-[14px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: false });

    expect(report.matches.map((m) => m.original).sort()).toEqual([
      'space-y-[16px]', 'text-[14px]',
    ]);
  });
});
