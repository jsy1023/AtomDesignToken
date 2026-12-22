import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// Positioning/scroll utilities take the same spacing scale as p/m/gap,
// but the spacing rule only knew those prefixes, so inset-[16px],
// top-[8px], scroll-mt-[64px] and -translate-x-[16px] survived --fix
// and passed --check with arbitrary pixels. leading-[24px] stays:
// line-height tokens are unitless ratios, there is no px token to map
// to without coupling it to the spacing scale.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-inset-scroll-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor inset/scroll/translate arbitrary pixels', () => {
  it('rewrites positioning and scroll spacing to same-size tokens', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const cls = "inset-[16px] inset-x-[8px] inset-y-[12px] '
        + 'top-[4px] right-[20px] bottom-[24px] left-[32px] start-[6px] end-[10px] '
        + 'scroll-m-[16px] scroll-mx-[8px] scroll-my-[12px] scroll-mt-[64px] '
        + 'scroll-mb-[40px] scroll-ml-[48px] scroll-mr-[14px] scroll-ms-[4px] scroll-me-[8px] '
        + 'scroll-p-[16px] scroll-px-[8px] scroll-py-[12px] scroll-pt-[20px] '
        + 'scroll-pb-[24px] scroll-pl-[32px] scroll-pr-[40px] scroll-ps-[48px] scroll-pe-[64px] '
        + '-translate-x-[16px] translate-y-[8px] '
        + 'leading-[24px] top-[13px] w-[16px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(report.totalMatches).toBe(29);
    for (const expected of [
      'inset-(--space-4)', 'inset-x-(--space-2)', 'inset-y-(--space-3)',
      'top-(--space-1)', 'right-(--space-5)', 'bottom-(--space-6)', 'left-(--space-8)',
      'start-(--atom-space-1-5)', 'end-(--atom-space-2-5)',
      'scroll-m-(--space-4)', 'scroll-mx-(--space-2)', 'scroll-my-(--space-3)',
      'scroll-mt-(--space-16)', 'scroll-mb-(--space-10)', 'scroll-ml-(--space-12)',
      'scroll-mr-(--atom-space-3-5)', 'scroll-ms-(--space-1)', 'scroll-me-(--space-2)',
      'scroll-p-(--space-4)', 'scroll-px-(--space-2)', 'scroll-py-(--space-3)',
      'scroll-pt-(--space-5)', 'scroll-pb-(--space-6)', 'scroll-pl-(--space-8)',
      'scroll-pr-(--space-10)', 'scroll-ps-(--space-12)', 'scroll-pe-(--space-16)',
      '-translate-x-(--space-4)', 'translate-y-(--space-2)',
    ]) {
      expect(updated).toContain(expected);
    }
    // No px line-height token, off-scale, and width stay for a human call.
    expect(updated).toContain('leading-[24px]');
    expect(updated).toContain('top-[13px]');
    expect(updated).toContain('w-[16px]');
  });

  it('reports them in a dry run so --check cannot pass over them', () => {
    const tmp = makeTempDir();
    fs.writeFileSync(
      path.join(tmp, 'page.tsx'),
      'export const cls = "inset-[16px] scroll-mt-[64px]";\n',
      'utf-8',
    );

    const report = scanAndRefactorDirectory(tmp, { fix: false });

    expect(report.matches.map((m) => m.original).sort()).toEqual([
      'inset-[16px]', 'scroll-mt-[64px]',
    ]);
  });
});
