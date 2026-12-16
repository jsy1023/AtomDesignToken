import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { measureBundle, formatBundleLines } from '../lib/services/bundleSize';
const REPO = path.resolve(__dirname, '..');
const TSX = path.join(REPO, 'node_modules', '.bin', 'tsx');

describe('bundle size report', () => {
  it('measures bytes/gzip, sorts desc, totals', () => {
    const r = measureBundle([
      { id: 'small', path: 'a.tsx', source: 'x' },
      { id: 'big', path: 'b.tsx', source: 'y'.repeat(5000) },
    ]);
    expect(r.entries[0].id).toBe('big');
    expect(r.largest?.id).toBe('big');
    expect(r.totalBytes).toBe(5001);
    expect(r.totalGzipBytes).toBeLessThan(r.totalBytes);
    expect(formatBundleLines(r)[0]).toContain('gzip');
  });
  it('CLI reports all registered components as JSON', () => {
    const r = spawnSync(TSX, ['src/cli.ts', 'bundle', '--json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.entries.length).toBeGreaterThanOrEqual(36);
    expect(report.totalGzipBytes).toBeGreaterThan(0);
  });
  it('CLI budget failure exits 1', () => {
    const r = spawnSync(TSX, ['src/cli.ts', 'bundle', '--budget=1'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(1);
  });
});
