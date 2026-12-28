import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';
import { scanSlopTargets } from '../lib/services/slopScan';

// Pattern audit (2026-12-26): the analyze scan stopped counting
// non-production files as brand evidence, but the refactor and slop
// walkers still scanned them. `refactor --fix` rewrote assertion
// strings in tests/fixtures and mutated vendored third-party code,
// and the slop gate failed CI on gradients that only exist in test
// fixtures or vendor files. Rendered showcases (examples/, stories)
// stay scanned; an explicitly named target root is still scanned.
const tempDirs: string[] = [];

function fixture(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-nonprod-scan-'));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

const VIOLATION = 'export const cls = "p-[16px] text-blue-500";\n';
const SLOP = 'export const cls = "bg-gradient-to-r shadow-xl";\n';

describe('refactor scan scope', () => {
  it('does not rewrite tests, fixtures, vendor, or minified files', () => {
    const dir = fixture({
      'src/page.tsx': VIOLATION,
      'src/__tests__/page.test.tsx': `expect(html).toContain('p-[16px] text-blue-500');\n`,
      'src/page.spec.tsx': VIOLATION,
      'tests/fixture.tsx': VIOLATION,
      'fixtures/sample.tsx': VIOLATION,
      'vendor/lib.js': VIOLATION,
      'src/widget.min.js': VIOLATION,
      'src/types.d.ts': 'export declare const cls: "p-[16px]";\n',
      'examples/demo.tsx': VIOLATION,
    });

    const report = scanAndRefactorDirectory(dir, { fix: true });

    // Production page + rendered example only.
    expect(report.scannedFiles).toBe(2);
    expect(fs.readFileSync(path.join(dir, 'src/page.tsx'), 'utf-8')).not.toContain('p-[16px]');
    expect(fs.readFileSync(path.join(dir, 'examples/demo.tsx'), 'utf-8')).not.toContain('p-[16px]');
    for (const rel of [
      'src/__tests__/page.test.tsx',
      'src/page.spec.tsx',
      'tests/fixture.tsx',
      'fixtures/sample.tsx',
      'vendor/lib.js',
      'src/widget.min.js',
      'src/types.d.ts',
    ]) {
      expect(fs.readFileSync(path.join(dir, rel), 'utf-8'), rel).toContain('p-[16px]');
    }
  });

  it('still scans an explicitly named tests directory', () => {
    const dir = fixture({ 'tests/fixture.tsx': VIOLATION });
    const report = scanAndRefactorDirectory(path.join(dir, 'tests'), { fix: false });
    expect(report.scannedFiles).toBe(1);
    expect(report.totalMatches).toBeGreaterThan(0);
  });
});

describe('slop scan scope', () => {
  it('does not fail the gate on fixtures or vendor files', () => {
    const dir = fixture({
      'src/page.tsx': 'export const cls = "p-4";\n',
      'src/__tests__/page.test.tsx': SLOP,
      'tests/fixture.tsx': SLOP,
      'vendor/lib.css': '.x { background: linear-gradient(red, blue); }\n',
      'src/widget.min.js': SLOP,
    });

    const result = scanSlopTargets(dir, ['.']);

    expect(result.scannedFiles).toBe(1);
    expect(result.findings).toEqual([]);
  });

  it('still audits an explicitly named tests directory', () => {
    const dir = fixture({ 'tests/fixture.tsx': SLOP });
    const result = scanSlopTargets(dir, ['tests']);
    expect(result.scannedFiles).toBe(1);
    expect(result.findings.length).toBeGreaterThan(0);
  });
});
