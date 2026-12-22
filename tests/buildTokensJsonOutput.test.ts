import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): init/add/submit/register/sync/skill install
 * accept --json, but `build:tokens` (alias `compile`) — the write command
 * an agent runs after editing tokens/tokens.json — rejected it as an
 * unknown flag (exit 2). Callers had to parse the human log to learn which
 * CSS/manifest files were written, and registry errors that flip the exit
 * code to 1 were only ⚠ lines.
 */
const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-build-tokens-json-'));
  dirs.push(dir);
  return dir;
};
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });
const seedTokens = (dir: string) => {
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('build:tokens --json machine-readable report', () => {
  it('emits one JSON object: written CSS + manifest; human log on stderr', () => {
    const dir = tmp();
    seedTokens(dir);
    const r = run(['build:tokens', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.filesWritten).toContain('css/tokens.css');
    expect(parsed.filesWritten).toContain('css/atom-ui.css');
    expect(parsed.filesWritten).toContain('atom.manifest.json');
    expect(parsed.manifest.file).toBe('atom.manifest.json');
    expect(typeof parsed.manifest.contentHash).toBe('string');
    expect(parsed.manifest.contentHash.length).toBeGreaterThan(0);
    expect(parsed.templateErrors).toEqual([]);
    expect(parsed.specErrors).toEqual([]);
    expect(fs.statSync(path.join(dir, 'css', 'atom-ui.css')).isFile()).toBe(true);
    expect(r.stderr).toContain('Successfully compiled tokens');
  }, 60_000);

  it('compile alias accepts --json too', () => {
    const dir = tmp();
    seedTokens(dir);
    const r = run(['compile', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
  }, 60_000);

  it('missing SSOT: JSON error, exit 2, nothing written', () => {
    const dir = tmp();
    const r = run(['build:tokens', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('tokens/tokens.json');
    expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
  }, 60_000);

  it('blocked destination: JSON error listing blockers, exit 2, nothing written', () => {
    const dir = tmp();
    seedTokens(dir);
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const r = run(['build:tokens', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.blocked.join('\n')).toContain('atom-ui.css');
    expect(fs.existsSync(path.join(dir, 'css', 'tokens.css'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  }, 60_000);
});
