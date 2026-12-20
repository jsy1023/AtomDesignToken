import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): numeric and enum flag values are validated
// before anything runs, but empty path/list values were not. Handlers do
// path.resolve(cwd, '') which is the cwd directory itself, so
// `ci init --cwd=` silently wrote the workflow into the current
// directory, `doctor --cwd=` / `mcp --cwd=` silently meant cwd, and
// `bundle --manifest=` reported the directory as an unreadable manifest.
// `init --components=` wrote every init file with no components, and the
// space form `feedback --report --json` read "--json" as the file path.
describe('CLI empty flag values are rejected before anything runs', () => {
  it('ci init rejects an empty --cwd before writing the workflow', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cwd-'));
    const r = run(['ci', 'init', '--cwd='], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--cwd');
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('doctor and mcp reject an empty --cwd instead of meaning cwd', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cwd-'));
    for (const args of [['doctor', '--cwd=', '--json'], ['mcp', '--cwd=', '--print-config']]) {
      const r = run(args, dir);
      expect(r.status, args.join(' ')).toBe(2);
      expect(r.stderr).toContain('--cwd');
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('empty --manifest / --out are usage errors, not the cwd directory', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-path-'));
    for (const args of [
      ['bundle', '--manifest=', '--json'],
      ['tokens', '--export-figma', '--out='],
      ['plan', '--check', 'plan.json', '--manifest='],
      ['instructions', '--check', '--manifest='],
    ]) {
      const r = run(args, dir);
      expect(r.status, args.join(' ')).toBe(2);
      expect(r.stderr).toContain(args.find((a) => a.endsWith('='))!.slice(0, -1));
    }
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('init rejects empty --components (both forms) before writing any file', () => {
    for (const compArgs of [['--components='], ['--components'], ['--components', '--yes']]) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-comp-'));
      const r = run(['init', ...compArgs, '--yes', '--no-tailwind', '--no-browser'], dir);
      expect(r.status, compArgs.join(' ')).toBe(2);
      expect(r.stderr).toContain('--components');
      expect(fs.readdirSync(dir)).toEqual([]);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('feedback --report does not swallow the next flag as its path', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-report-'));
    const r = run(['feedback', '--report', '--json'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--report');
    expect(r.stderr).not.toContain('판정 파일을 읽을 수 없습니다: --json');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('non-empty path values still work', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cwd-ok-'));
    const r = run(['ci', 'init', `--cwd=${dir}`], dir);
    expect(r.status).toBe(0);
    expect(fs.existsSync(path.join(dir, '.github', 'workflows', 'atomsystem-guard.yml'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
