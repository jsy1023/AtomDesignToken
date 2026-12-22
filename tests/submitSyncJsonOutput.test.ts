import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): add/refactor and the read-only gates emit
 * --json, but submit/register and sync — the SSOT write commands an agent
 * runs after generating a component spec — rejected --json as an unknown
 * flag. Callers had to parse ✨/🔄 prose to learn the registered id, the
 * files written, validation errors, or sync warnings.
 */
const tempDirs: string[] = [];
const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-sync-json-'));
  tempDirs.push(dir);
  return dir;
}

function run(dir: string, argv: string[], input?: string) {
  return runCli([cli, ...argv], { cwd: dir, encoding: 'utf-8', timeout: 60_000, input });
}

const validSpec = {
  id: 'status-pill',
  name: 'Status Pill',
  category: 'Feedback',
  description: 'Compact semantic status pill',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'Inline status labels' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: {
        background: '--atom-color-primary-subtle',
        textColor: '--atom-color-primary',
      },
    },
  ],
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('submit/register --json machine-readable report', () => {
  it('valid spec: one JSON object with component id and files written', () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, 'status-pill.atom.json'), JSON.stringify(validSpec));
    const r = run(dir, ['submit', 'status-pill.atom.json', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.component.id).toBe('status-pill');
    expect(parsed.filesWritten.length).toBeGreaterThan(0);
    expect(r.stderr).toContain('Registered component "status-pill"');
  }, 60_000);

  it('invalid spec via register alias: JSON errors, exit 1, nothing registered', () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, 'bad.atom.json'), JSON.stringify({ id: 'Bad_ID', category: 'Unknown' }));
    const r = run(dir, ['register', 'bad.atom.json', '--json']);
    expect(r.status).toBe(1);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.errors.length).toBeGreaterThan(0);
  }, 60_000);

  it('missing file and missing argument: JSON error objects, exit 1', () => {
    const dir = tempDir();
    const missing = run(dir, ['submit', 'nope.atom.json', '--json']);
    expect(missing.status).toBe(1);
    expect(JSON.parse(missing.stdout)).toMatchObject({ ok: false });
    expect(JSON.parse(missing.stdout).error).toContain('not found');

    const noArg = run(dir, ['submit', '--json']);
    expect(noArg.status).toBe(1);
    expect(JSON.parse(noArg.stdout).error).toContain('component spec');
  }, 60_000);

  it('stdin spec with --json keeps stdout parseable', () => {
    const dir = tempDir();
    const r = run(dir, ['submit', '-', '--json'], JSON.stringify(validSpec));
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: true, component: { id: 'status-pill' } });
  }, 60_000);
});

describe('sync --json machine-readable report', () => {
  it('emits counts, files written and warning arrays as one JSON object', () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, 'status-pill.atom.json'), JSON.stringify(validSpec));
    expect(run(dir, ['submit', 'status-pill.atom.json']).status).toBe(0);
    const r = run(dir, ['sync', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.components).toBeGreaterThan(0);
    expect(parsed.scannedFiles).toBeGreaterThan(0);
    expect(parsed.filesWritten.length).toBeGreaterThan(0);
    expect(parsed.templateErrors).toEqual([]);
    expect(parsed.specErrors).toEqual([]);
    expect(r.stderr).toContain('Synchronized AtomSystem SSOT Registry');
  }, 60_000);

  it('malformed SSOT: JSON error object, exit 2', () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '{broken');
    const r = run(dir, ['sync', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('tokens/tokens.json');
  }, 60_000);

  it('plain sync output is unchanged', () => {
    const dir = tempDir();
    const r = run(dir, ['sync']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Synchronized AtomSystem SSOT Registry');
    expect(() => JSON.parse(r.stdout)).toThrow();
  }, 60_000);
});
