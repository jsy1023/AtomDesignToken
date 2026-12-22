import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): `theme --list --json` exists and the other
 * write commands (init/add/submit/register/sync/skill install/
 * build:tokens) accept --json, but applying a theme — the write an agent
 * runs to switch themes — rejected it: `theme --set=<id> --json` and
 * `theme <id> --json` failed validation ("--json only works with
 * --list", exit 2), so callers had to parse the human log to learn the
 * applied id/mode and whether the manifest was resynced.
 */
const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-set-json-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'tokens', 'tokens.json'),
    JSON.stringify({
      theme: {
        activeThemeId: 'a',
        presets: {
          a: { name: 'A', mode: 'light', tokens: {} },
          b: { name: 'B', mode: 'dark', tokens: {} },
        },
      },
    }),
  );
  return dir;
};
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('theme --set --json machine-readable report', () => {
  it('--set=<id> --json emits one JSON object; human log on stderr', () => {
    const dir = tmp();
    const r = run(['theme', '--set=b', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.theme).toEqual({ id: 'b', name: 'B', mode: 'dark' });
    expect(parsed.previousThemeId).toBe('a');
    expect(parsed.filesWritten).toContain('tokens/tokens.json');
    expect(parsed.filesWritten).toContain('css/atom-ui.css');
    expect(parsed.manifestRefreshed).toBe(false);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('b');
    expect(r.stderr).toContain('Theme applied');
  }, 60_000);

  it('positional <id> --json applies and reports too', () => {
    const dir = tmp();
    const r = run(['theme', 'b', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.theme.id).toBe('b');
  }, 60_000);

  it('unknown id: JSON error with suggestion + available ids, exit 2, nothing written', () => {
    const dir = tmp();
    const r = run(['theme', '--set=bb', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('bb');
    expect(parsed.availableThemeIds).toEqual(['a', 'b']);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('a');
  }, 60_000);

  it('missing SSOT: JSON error, exit 2', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-set-json-empty-'));
    dirs.push(dir);
    const r = run(['theme', '--set=b', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('tokens/tokens.json');
  }, 60_000);

  it('theme --json alone still rejected (would launch the floating server)', () => {
    const dir = tmp();
    const r = run(['theme', '--json'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--json');
  }, 60_000);
});
