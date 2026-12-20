import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): numeric flag values are validated before
// anything runs, but enum/string flag values were not. `init
// --preset=mobil --yes` printed "Unknown preset" with exit 2 yet still
// wrote every init file, `plan --check <file> --format=vuee` silently
// ignored the bad format (only --code checked it, after plan
// validation), `init --preset` with no value silently fell through to
// the default selection, and `theme --set=` launched the floating
// server instead of reporting the missing theme id.
describe('CLI enum flag values are validated before anything runs', () => {
  it('init rejects an unknown --preset before writing any file', () => {
    for (const presetArgs of [['--preset=mobil'], ['--preset', 'mobil'], ['--preset'], ['--preset', '--yes']]) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preset-'));
      const r = run(['init', ...presetArgs, '--yes', '--no-tailwind', '--no-browser'], dir);
      expect(r.status, presetArgs.join(' ')).toBe(2);
      expect(r.stderr).toContain('--preset');
      expect(fs.readdirSync(dir)).toEqual([]);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('init suggests the closest preset for a typo', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preset-'));
    const r = run(['init', '--preset=mobil', '--yes', '--no-tailwind', '--no-browser'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('mobile');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('plan rejects an unknown --format even without --code', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-format-'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, JSON.stringify({ name: 'x', nodes: [] }));
    for (const value of ['vuee', 'REACT', '']) {
      const r = run(['plan', '--check', file, `--format=${value}`], dir);
      expect(r.status, `--format=${value}`).toBe(2);
      expect(r.stderr).toContain('--format');
      expect(r.stderr).toContain('react');
      expect(r.stderr).toContain('vue');
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('instructions rejects an unknown --target before writing, with a suggestion', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-target-'));
    const r = run(['instructions', '--target=claud', '--write'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--target');
    expect(r.stderr).toContain('claude');
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('theme rejects an empty --set instead of launching the floating server', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-set-'));
    const r = run(['theme', '--set=', '--no-open'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--set');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('valid enum values still work', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preset-ok-'));
    const init = run(['init', '--preset=none', '--yes', '--no-tailwind', '--no-browser'], dir);
    expect(init.status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(true);
    const instructions = run(['instructions', '--target=all', '--check'], dir);
    expect(instructions.status).not.toBe(2);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
