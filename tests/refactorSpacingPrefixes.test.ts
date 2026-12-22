import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// Real consumer flow (2026-12-22): init a project, then run
// `refactor app --fix` on a page using directional spacing utilities.
// Only bare p-[…]/m-[…] were rewritten; px-/py-/pt-/mx-/mt-… and most
// gap-[…] values survived --fix and the follow-up --check still
// reported 0 patterns, so arbitrary pixel spacing passed the CI gate.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-spacing-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor spacing utilities', () => {
  it('rewrites directional padding/margin and gap arbitrary pixels to space tokens', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const cls = "px-[16px] py-[8px] pt-[12px] pb-[4px] pl-[20px] pr-[24px] '
        + 'mx-[16px] my-[8px] mt-[32px] mb-[40px] ml-[48px] mr-[64px] '
        + 'gap-[4px] gap-[20px] gap-[24px] gap-[32px] gap-x-[16px] gap-y-[8px] '
        + 'p-[20px] m-[40px] w-[16px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(report.totalMatches).toBe(20);
    for (const expected of [
      'px-(--space-4)', 'py-(--space-2)', 'pt-(--space-3)', 'pb-(--space-1)',
      'pl-(--space-5)', 'pr-(--space-6)',
      'mx-(--space-4)', 'my-(--space-2)', 'mt-(--space-8)', 'mb-(--space-10)',
      'ml-(--space-12)', 'mr-(--space-16)',
      'gap-(--space-1)', 'gap-(--space-5)', 'gap-(--space-6)', 'gap-(--space-8)',
      'gap-x-(--space-4)', 'gap-y-(--space-2)',
      'p-(--space-5)', 'm-(--space-10)',
    ]) {
      expect(updated).toContain(expected);
    }
    // Width is not a spacing utility; it stays for a human call.
    expect(updated).toContain('w-[16px]');
    expect(updated).not.toMatch(/(?:^|\s)(?:p|m|gap)[xytrbl]?-\[\d+px\]/);
  });

  it('reports directional spacing in a dry run so --check cannot pass over it', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'page.tsx'),
      'export const cls = "px-[16px] mt-[32px] gap-[24px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: false });

    expect(report.matches.map((m) => m.original).sort()).toEqual([
      'gap-[24px]', 'mt-[32px]', 'px-[16px]',
    ]);
  });
});
