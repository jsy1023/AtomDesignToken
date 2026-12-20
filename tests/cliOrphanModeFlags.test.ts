import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-orphan-'));

// Pattern audit (2026-12-19): conflicting modes and duplicate value flags
// are rejected, but mode-only flags used without their mode were still
// silently ignored with exit 0. `plan --check <file> --out=fixed.json`
// looked like it wrote the fixed plan, `tokens --audit --out=report.md`
// wrote nothing, `release --out=guide.md` ran the readiness check instead
// of writing a guide, `recipe login --force` only printed the detail, and
// `theme --list --port=4011` never bound that port. Each handler reads
// these flags inside one mode branch only, so the validator must reject
// them before anything runs.
describe('CLI mode-only flags without their mode are rejected', () => {
  it('plan rejects --out/--synced/--format/--manifest/--json outside their mode', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, '{"name":"x","nodes":[]}');
    const cases: Array<[string[], string]> = [
      [['plan', '--check', file, '--out=fixed.json'], '--fix'],
      [['plan', '--check', file, '--synced=button'], '--figma'],
      [['plan', '--check', file, '--format=vue'], '--code'],
      [['plan', '--code', file, '--json'], '--code'],
      [['plan', '--diff', file, file, '--manifest=atom.manifest.json'], '--diff'],
      [['plan', file, '--out=fixed.json'], '--fix'],
    ];
    for (const [argv, mode] of cases) {
      const r = run(argv, dir);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain(mode);
    }
    expect(fs.existsSync(path.join(dir, 'fixed.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('tokens rejects --out/--manifest/--json outside their mode', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    const cases: Array<[string[], string]> = [
      [['tokens', '--audit', '--out=report.md'], '--cleanup'],
      [['tokens', '--contrast', '--manifest=atom.manifest.json'], '--audit'],
      [['tokens', '--export-figma', '--json'], '--export-figma'],
      [['tokens', '--out=report.md'], '--cleanup'],
    ];
    for (const [argv, mode] of cases) {
      const r = run(argv, dir);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain(mode);
    }
    expect(fs.existsSync(path.join(dir, 'report.md'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('release rejects --out without --migration and --json with it', () => {
    for (const argv of [
      ['release', '--check', '--out=guide.md'],
      ['release', '--out=guide.md'],
      ['release', '--migration=0.19.0..unreleased', '--json'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain('--migration');
    }
  });

  it('recipe rejects --force without --apply; theme rejects server flags outside the floating server', () => {
    for (const [argv, needle] of [
      [['recipe', 'login', '--force'], '--apply'],
      [['recipe', '--overwrite'], '--apply'],
      [['theme', '--list', '--port=4011'], '--port'],
      [['theme', '--cli', '--no-open'], '--no-open'],
      [['theme', 'some-theme', '--port=4011'], '--port'],
    ] as Array<[string[], string]>) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain(needle);
    }
  });

  it('the same flags still work with their mode', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, '{"name":"x","nodes":[]}');
    expect(run(['plan', '--fix', file, '--out=fixed.json'], dir).status).not.toBe(2);
    expect(fs.existsSync(path.join(dir, 'fixed.json'))).toBe(true);
    expect(run(['tokens', '--cleanup', '--out=report.md'], dir).status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'report.md'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
    expect(run(['recipe', 'login', '--json']).status).toBe(0);
    expect(run(['theme', '--list']).status).toBe(0);
    expect(run(['release', '--check', '--json']).status).not.toBe(2);
  });
});
