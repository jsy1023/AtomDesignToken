import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (argv: string[], cwd = REPO) =>
  runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd, encoding: 'utf-8', timeout: 60_000 });

// Pattern audit (2026-12-22): every other write/report command accepts
// --json, but release --migration --json was rejected by central
// validation, so an agent appending --json uniformly could not get the
// guide (or the --out result) as one parseable object.
describe('release --migration --json', () => {
  it('emits the guide as one JSON object', () => {
    const r = run(['release', '--migration=0.19.0..unreleased', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.from).toBe('0.19.0');
    expect(Array.isArray(parsed.breaking)).toBe(true);
    expect(parsed.markdown).toContain('0.19.0');
  }, 60_000);

  it('--out=<file> --json writes markdown and reports the result as JSON', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-migration-json-'));
    try {
      const r = run(['release', '--migration=0.19.0..unreleased', '--out=guide.md', '--json'], dir);
      expect(r.status).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.out).toBe(path.join(dir, 'guide.md'));
      expect(fs.readFileSync(path.join(dir, 'guide.md'), 'utf-8')).toContain('0.19.0');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('--out=- --json is a usage error with a JSON error object', () => {
    const r = run(['release', '--migration=0.19.0..unreleased', '--out=-', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toMatch(/--out=-/);
  }, 60_000);

  it('invalid range --json emits {ok:false,error}, exit 2', () => {
    const r = run(['release', '--migration=bogus', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toMatch(/--migration/);
  }, 60_000);
});
