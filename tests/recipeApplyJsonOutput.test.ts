import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): every other write command (init/add/
 * submit/sync/skill install/build:tokens/theme --set/mcp
 * --write-config) accepts --json, but `recipe <id> --apply --json` was
 * rejected as conflicting flags (exit 2). An agent applying a recipe —
 * the purpose-first entry point — had to parse the human log to learn
 * which components were installed vs kept and where the template went.
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-recipe-json-'));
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

describe('recipe --apply --json machine-readable report', () => {
  it('applies and emits one JSON object; human log on stderr', () => {
    const dir = initialized();
    // init already seeds templates; remove one so apply installs it.
    fs.rmSync(path.join(dir, 'templates', 'login.template.json'), { force: true });
    const r = run(['recipe', 'login', '--apply', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.recipe.id).toBe('login');
    expect(parsed.components.length).toBeGreaterThan(0);
    expect(parsed.components.every((c: any) => c.status === 'installed')).toBe(true);
    expect(parsed.template).toEqual({ path: 'templates/login.template.json', status: 'installed' });
    expect(fs.existsSync(path.join(dir, 'templates', 'login.template.json'))).toBe(true);
    expect(r.stderr).toContain('레시피 적용');
  }, 60_000);

  it('re-applying reports kept components and template instead of installed', () => {
    const dir = initialized();
    expect(run(['recipe', 'login', '--apply', '--json'], dir).status).toBe(0);
    const r = run(['recipe', 'login', '--apply', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.components.every((c: any) => c.status === 'kept')).toBe(true);
    expect(parsed.template.status).toBe('kept');
  }, 60_000);

  it('unknown recipe emits {ok:false,error,suggestion?} and exits 2', () => {
    const dir = tmp();
    const r = run(['recipe', 'logn', '--apply', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('logn');
    expect(fs.readdirSync(dir)).toEqual([]);
  }, 60_000);

  it('uninitialized project emits {ok:false,error} and exits 2, writing nothing', () => {
    const dir = tmp();
    const r = run(['recipe', 'login', '--apply', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('init');
    expect(fs.readdirSync(dir)).toEqual([]);
  }, 60_000);

  it('plain --apply without --json keeps the human log on stdout', () => {
    const dir = initialized();
    const r = run(['recipe', 'login', '--apply'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toContain('레시피 적용');
    expect(() => JSON.parse(r.stdout)).toThrow();
  }, 60_000);
});
