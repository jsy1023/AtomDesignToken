import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): every read-only report and CI gate accepts
 * --json, but `add` — the mutating command an agent runs to install
 * components — rejected it as an unknown flag (exit 2). Callers had to
 * parse the human install log (✓/↷ lines, "already installed" prose) to
 * learn what was installed, what was kept, and whether a name failed.
 */
const tempDirs: string[] = [];
const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-json-'));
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

describe('add --json machine-readable install report', () => {
  it('emits one JSON object: installed component and block, human log on stderr', () => {
    const dir = tempDir();
    const r = run(dir, ['add', 'button', 'pricing-table', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]).toMatchObject({
      requested: 'button',
      name: 'button',
      kind: 'component',
      status: 'installed',
      file: 'components/ui/Button.tsx',
    });
    expect(parsed.items[1]).toMatchObject({
      requested: 'pricing-table',
      name: 'pricing-table',
      kind: 'block',
      status: 'installed',
    });
    expect(parsed.items[1].file).toMatch(/^components\/blocks\//);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
    // The human install log is preserved, just not on stdout.
    expect(r.stderr).toContain('Added button component');
  }, 60_000);

  it('reports kept when the file already exists, and the alias resolution', () => {
    const dir = tempDir();
    expect(run(dir, ['add', 'modal']).status).toBe(0);
    const r = run(dir, ['add', 'dialog', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.items[0]).toMatchObject({
      requested: 'dialog',
      name: 'modal',
      kind: 'component',
      status: 'kept',
    });
  }, 60_000);

  it('unknown item: JSON error with suggestion, exit 2, other items still reported', () => {
    const dir = tempDir();
    const r = run(dir, ['add', 'button', 'buton', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.items[0]).toMatchObject({ name: 'button', status: 'installed' });
    expect(parsed.items[1]).toMatchObject({
      requested: 'buton',
      status: 'error',
      suggestion: 'button',
    });
  }, 60_000);

  it('no names: JSON error object instead of the catalog on stdout, exit 2', () => {
    const dir = tempDir();
    const r = run(dir, ['add', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.items).toEqual([]);
    expect(parsed.error).toContain('specify an item');
  }, 60_000);

  it('plain add output is unchanged', () => {
    const dir = tempDir();
    const r = run(dir, ['add', 'button']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Added button component');
    expect(() => JSON.parse(r.stdout)).toThrow();
  }, 60_000);
});
