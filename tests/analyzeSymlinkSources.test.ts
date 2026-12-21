import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-symlink-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

const CARD = [
  'export function SharedCard() {',
  '  return <button style={{ color: "#4f46e5" }}>Pay</button>;',
  '}',
].join('\n');

describe('analyze symlink sources', () => {
  it('scans a symlinked source file instead of silently skipping it', () => {
    const tmp = makeTempDir();
    const shared = path.join(tmp, 'shared');
    fs.mkdirSync(shared, { recursive: true });
    fs.writeFileSync(path.join(shared, 'SharedCard.tsx'), CARD, 'utf-8');
    const src = path.join(tmp, 'src');
    fs.mkdirSync(src, { recursive: true });
    fs.symlinkSync(path.join(shared, 'SharedCard.tsx'), path.join(src, 'SharedCard.tsx'));

    const report = analyzeProject(tmp);

    expect(report.scannedFiles).toBe(1);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#4f46e5');
    expect(report.scanErrors).toEqual([]);
  });

  it('scans a symlinked source directory once, even with a cycle link back', () => {
    const tmp = makeTempDir();
    const shared = path.join(tmp, 'shared-ui');
    fs.mkdirSync(shared, { recursive: true });
    fs.writeFileSync(path.join(shared, 'SharedCard.tsx'), CARD, 'utf-8');
    const src = path.join(tmp, 'src');
    fs.mkdirSync(src, { recursive: true });
    fs.symlinkSync(shared, path.join(src, 'shared'), 'dir');
    // Cycle: src/loop -> src. Must terminate and not double-count.
    fs.symlinkSync(src, path.join(src, 'loop'), 'dir');

    const report = analyzeProject(tmp);

    expect(report.scannedFiles).toBe(1);
    expect(report.suggestedBrandColor).toBe('#4f46e5');
  });

  it('reports a broken symlink as an unscanned entry instead of hiding it', () => {
    const tmp = makeTempDir();
    const src = path.join(tmp, 'src');
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, 'App.tsx'), CARD, 'utf-8');
    fs.symlinkSync(path.join(tmp, 'gone.tsx'), path.join(src, 'Gone.tsx'));

    const report = analyzeProject(tmp);

    expect(report.scannedFiles).toBe(1);
    expect(report.scanErrors).toHaveLength(1);
    expect(report.scanErrors[0]).toContain('Gone.tsx');
  });
});
