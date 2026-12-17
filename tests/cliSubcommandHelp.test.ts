import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  spawnSync('npx', ['tsx', cli, ...args], { cwd, encoding: 'utf-8' });

// Regression: `init --help` initialized the project and `manifest --help`
// wrote atom.manifest.json instead of showing help; `add --help` errored.
describe('CLI subcommand help runs nothing', () => {
  it.each([
    ['init', '--help'],
    ['init', '-h'],
    ['manifest', '--help'],
    ['add', '--help'],
    ['tokens', '--help'],
    ['check', '--help'],
  ])('%s %s prints usage, exits 0, and writes no files', (command, flag) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-help-'));
    try {
      const r = run([command, flag], dir);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('Usage:');
      expect(r.stdout).toContain(command);
      expect(r.stdout + r.stderr).not.toContain('❌');
      expect(fs.readdirSync(dir)).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('help <command> shows that command only', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-help-'));
    try {
      const r = run(['help', 'init'], dir);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('init [--tailwind|--no-tailwind]');
      expect(r.stdout).not.toContain('tokens --cleanup');
      expect(fs.readdirSync(dir)).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
