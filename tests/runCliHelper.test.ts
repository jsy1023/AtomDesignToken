import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCli, TSX_ENTRY, TSC_ENTRY } from './helpers/runCli';

const REPO = process.cwd();

describe('tests/helpers/runCli cross-OS runner', () => {
  it('resolves tsx/tsc JS entries that exist (no .bin shim)', () => {
    expect(fs.existsSync(TSX_ENTRY)).toBe(true);
    expect(fs.existsSync(TSC_ENTRY)).toBe(true);
    expect(TSX_ENTRY).not.toContain('.bin');
  });

  it('runs the CLI through process.execPath', () => {
    const r = runCli(['src/cli.ts', '--help'], { cwd: REPO, timeout: 60_000 });
    expect(r.status).toBe(0);
    expect(r.stdout.length).toBeGreaterThan(0);
  }, 60_000);

  it('no test spawns .bin shims or npx tsx/tsc directly (Windows ENOENT)', () => {
    const offenders: string[] = [];
    for (const f of fs.readdirSync(path.join(REPO, 'tests')).filter((n) => n.endsWith('.test.ts'))) {
      const src = fs.readFileSync(path.join(REPO, 'tests', f), 'utf-8');
      if (/node_modules['"/, ]+\.bin/.test(src) || /['"]npx['"]\s*,\s*\[\s*['"](tsx|tsc)['"]/.test(src)) offenders.push(f);
    }
    expect(offenders).toEqual([]);
  });
});
