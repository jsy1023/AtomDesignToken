import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): add/submit/register/sync and every read-only
 * gate accept --json, but `init` — the first mutating command an agent or
 * CI runs — rejected it as an unknown flag (exit 2). Callers had to parse
 * the human log (✓/↷ lines, next-step prose) to learn which files were
 * written vs kept, which components landed, and whether the CSS linked.
 */
const tempDirs: string[] = [];
const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-json-'));
  tempDirs.push(dir);
  return dir;
}

function run(dir: string, argv: string[]) {
  return runCli([cli, ...argv], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('init --json machine-readable setup report', () => {
  it('emits one JSON object: written files, components, manifest; human log on stderr', () => {
    const dir = tempDir();
    const r = run(dir, ['init', '--no-browser', '--components=button', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.tailwind).toBe(false);
    expect(parsed.components.selected).toEqual(['button']);
    expect(parsed.components.installed).toContain('button');
    expect(parsed.filesWritten).toContain('tokens/tokens.json');
    expect(parsed.filesWritten).toContain('atom.manifest.json');
    expect(parsed.filesWritten).toContain('components/ui/Button.tsx');
    expect(parsed.manifest.file).toBe('atom.manifest.json');
    expect(parsed.manifest.contentHash).toMatch(/^[0-9a-f]{16,}$/);
    expect(parsed.cssLinked).toEqual({ updated: [], alreadyLinked: [] });
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
    // The human setup log is preserved, just not on stdout.
    expect(r.stderr).toContain('AtomSystem base files initialized');
  }, 60_000);

  it('re-init reports kept files instead of claiming a fresh write', () => {
    const dir = tempDir();
    expect(run(dir, ['init', '--no-browser', '--preset=none']).status).toBe(0);
    const r = run(dir, ['init', '--no-browser', '--preset=none', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.filesKept).toContain('tokens/tokens.json');
    expect(parsed.filesWritten).not.toContain('tokens/tokens.json');
  }, 60_000);

  it('unknown component: JSON error with suggestion, exit 2, nothing written', () => {
    const dir = tempDir();
    const r = run(dir, ['init', '--no-browser', '--components=buton', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('buton');
    expect(parsed.suggestion).toBe('button');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  }, 60_000);

  it('blocked destination: JSON error listing blockers, exit 2, nothing written', () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, 'tokens', 'tokens.json'), { recursive: true });
    const r = run(dir, ['init', '--no-browser', '--preset=none', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.blocked.join('\n')).toContain('tokens');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  }, 60_000);
});
