import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-scan-'));

// Pattern audit (2026-12-20): walk() used statSync with no guard, so one
// broken symlink in a scanned tree crashed refactor/audit with a raw
// ENOENT stack (after --fix had already rewritten earlier files), and a
// symlinked directory cycle recursed until the path blew up. Unscanned
// entries must be reported, not crash the run or pass --check silently.
describe('refactor scan survives broken links and cycles', () => {
  it('reports a broken symlink and still scans the rest', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'a.tsx'), 'export const c = "#3182f6";\n');
    fs.symlinkSync(path.join(dir, 'missing.tsx'), path.join(dir, 'broken.tsx'));
    const report = scanAndRefactorDirectory(dir, { fix: true });
    expect(report.scannedFiles).toBe(1);
    expect(report.fixedFiles).toBe(1);
    expect(report.errors.join(' ')).toContain('broken.tsx');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('does not recurse forever through a symlinked directory cycle', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'a.tsx'), 'export const c = 1;\n');
    fs.symlinkSync(dir, path.join(dir, 'src', 'loop'), 'dir');
    const report = scanAndRefactorDirectory(dir, {});
    expect(report.scannedFiles).toBe(1);
    expect(report.errors.join(' ')).toContain('loop');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('CLI --check exits 2 naming the unscanned entry instead of crashing or passing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'a.tsx'), 'export const c = 1;\n');
    fs.symlinkSync(path.join(dir, 'nope.tsx'), path.join(dir, 'src', 'broken.tsx'));
    const r = runCli([cli, 'refactor', 'src', '--check'], { cwd: dir, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(`${r.stdout}\n${r.stderr}`).toContain('broken.tsx');
    expect(`${r.stdout}\n${r.stderr}`).not.toMatch(/at Object\.|node:internal/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
