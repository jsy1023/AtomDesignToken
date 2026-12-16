import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { SNAPSHOT_BUDGETS, checkSnapshots, formatSnapshotLines } from '../lib/services/snapshotGuard';

describe('snapshot size guard', () => {
  it('current generated snapshots are within budget', () => {
    const sizes: Record<string, number | null> = {};
    for (const b of SNAPSHOT_BUDGETS) {
      const p = path.join(process.cwd(), b.path);
      sizes[b.path] = fs.existsSync(p) ? fs.statSync(p).size : null;
    }
    const { ok, results } = checkSnapshots(sizes);
    expect(formatSnapshotLines(results).filter((l) => l.startsWith('❌'))).toEqual([]);
    expect(ok).toBe(true);
  });

  it('over-budget and missing files fail', () => {
    const { ok, results } = checkSnapshots(
      { 'a.json': 200, 'b.md': null },
      [
        { path: 'a.json', maxBytes: 100 },
        { path: 'b.md', maxBytes: 100 },
      ],
    );
    expect(ok).toBe(false);
    expect(results.every((r) => !r.ok)).toBe(true);
  });
});
