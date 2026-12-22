import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): every other write command accepts --json,
 * and `instructions --check --json` already reports per-file sync, but
 * `instructions --write --json` was rejected (exit 2, --json required
 * --check). An agent repairing drift — the exact follow-up the --check
 * report tells it to run — had to parse the human log to learn which
 * guide files were created, updated, repaired, or already in sync.
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-instructions-json-'));
  dirs.push(dir);
  return dir;
};
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });
const initialized = () => {
  const dir = tmp();
  const r = run(['init', '--yes', '--no-browser', '--no-tailwind', '--preset=none'], dir);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('instructions --write --json machine-readable report', () => {
  it('creates a missing guide and emits one JSON object; human log on stderr', () => {
    const dir = initialized();
    fs.rmSync(path.join(dir, 'AGENTS.md'));
    const r = run(['instructions', '--write', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.targets).toEqual([{ target: 'agents', file: 'AGENTS.md', status: 'created' }]);
    expect(parsed.manifest.contentHash.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(true);
    expect(r.stderr).toContain('AGENTS.md');
    const check = run(['instructions', '--check', '--json'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  }, 60_000);

  it('--target=all reports updated vs unchanged per file, preserving hand-written content', () => {
    const dir = initialized();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# My rules\n');
    const r = run(['instructions', '--target=all', '--write', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    const byTarget = Object.fromEntries(parsed.targets.map((t: any) => [t.target, t.status]));
    expect(byTarget.agents).toBe('updated');
    expect(byTarget.claude).toBe('unchanged');
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('# My rules');
  }, 60_000);

  it('blocked destination emits {ok:false,blocked} and writes nothing', () => {
    const dir = initialized();
    for (const f of ['AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md']) {
      fs.rmSync(path.join(dir, f), { force: true });
    }
    fs.mkdirSync(path.join(dir, 'CLAUDE.md'));
    const r = run(['instructions', '--target=all', '--write', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.blocked.join(' ')).toContain('CLAUDE.md');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  }, 60_000);

  it('--json without --write/--check is still rejected instead of ignored', () => {
    const dir = initialized();
    const r = run(['instructions', '--json'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--json');
  }, 60_000);

  it('plain --write without --json keeps the human log on stdout', () => {
    const dir = initialized();
    fs.rmSync(path.join(dir, 'AGENTS.md'));
    const r = run(['instructions', '--write'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toContain('AGENTS.md');
    expect(() => JSON.parse(r.stdout)).toThrow();
  }, 60_000);
});
