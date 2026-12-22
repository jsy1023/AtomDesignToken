import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanSlopTargets } from '../lib/services/slopScan';
import { runCli } from './helpers/runCli';

/**
 * Naming the same scan target twice (`check slop app app`, overlapping
 * `check slop app app/page.tsx ./app`, `refactor --check app app`)
 * scanned every file once per mention: findings were reported two or
 * three times and scanned-file counts were inflated, so the gate
 * output no longer matched the project on disk.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-scan-dup-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'app'));
  fs.writeFileSync(
    path.join(dir, 'app', 'page.tsx'),
    'export const x = <div style={{ background: "linear-gradient(red, blue)" }} />;\n',
  );
  fs.writeFileSync(path.join(dir, 'app', 'clean.tsx'), 'export const c = 1;\n');
  return dir;
}

describe('scan targets are deduplicated within one invocation', () => {
  it('check slop counts each file and finding once for duplicate/overlapping targets', () => {
    const dir = fixture();
    const result = scanSlopTargets(dir, ['app', 'app/page.tsx', './app']);
    expect(result.scannedFiles).toBe(2);
    expect(result.findings).toHaveLength(1);
    expect(result.errors).toBe(1);
  });

  it('refactor scans each file once for duplicate/overlapping targets', () => {
    const dir = fixture();
    const cli = path.join(process.cwd(), 'src', 'cli.ts');
    const r = runCli([cli, 'refactor', '--check', 'app', './app', 'app/page.tsx'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.stdout).toContain('Files Scanned: 2');
    expect(r.stdout).not.toContain('app, ./app');
  });
});
