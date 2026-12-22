import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (argv: string[], cwd = REPO) =>
  runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd, encoding: 'utf-8', timeout: 60_000 });

// Pattern audit (2026-12-22): central validation errors emit
// {ok:false,error} on stdout under --json, but handler-level usage/IO
// errors (tokens with no mode, bundle with a missing manifest, unknown
// recipe detail, feedback with no --report, unknown ci command) printed
// only to stderr, leaving stdout empty for an agent appending --json
// uniformly.
describe('handler errors emit {ok:false,error} under --json', () => {
  const cases: Array<{ argv: string[]; cwd?: string; match: RegExp }> = [
    { argv: ['tokens', '--json'], match: /tokens --audit/ },
    { argv: ['bundle', '--json', '--manifest=/nonexistent/atom.manifest.json'], match: /manifest/ },
    { argv: ['recipe', 'nope-xyz', '--json'], match: /Unknown recipe/ },
    { argv: ['feedback', '--json'], match: /feedback --report/ },
    { argv: ['feedback', '--report', 'nope.json', '--json'], match: /판정 파일/ },
    { argv: ['ci', '--json'], match: /Unknown ci command/ },
    { argv: ['ci', 'init', '--cwd=/nonexistent-dir-xyz', '--json'], match: /ci project directory/ },
    { argv: ['doctor', '--cwd=/nonexistent-dir-xyz', '--json'], match: /doctor project directory/ },
    { argv: ['check', 'slop', '/nonexistent-dir-xyz', '--json'], match: /Slop audit target not found/ },
    { argv: ['dev', '--json'], match: /atomsystem dev </ },
    { argv: ['theme', '--cli', '--json'], match: /interactive terminal/ },
  ];

  for (const { argv, match } of cases) {
    it(`${argv.join(' ')} -> parseable error object, exit 2`, () => {
      const r = run(argv);
      expect(r.status).toBe(2);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toMatch(match);
      expect(r.stderr.length).toBeGreaterThan(0);
    }, 60_000);
  }

  it('tokens --contrast --json in an uninitialized dir -> parseable error object', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-handler-json-'));
    try {
      const r = run(['tokens', '--contrast', '--json'], dir);
      expect(r.status).toBe(2);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toMatch(/tokens\.json/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('check slop --json with no default dirs -> parseable error object', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-handler-json-'));
    try {
      const r = run(['check', 'slop', '--json'], dir);
      expect(r.status).toBe(2);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toMatch(/default slop audit directories/);
      expect(parsed.scanDirs).toContain('app');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('plan --figma --json on an invalid plan -> structured report, exit 1', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-handler-json-'));
    try {
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      fs.writeFileSync(path.join(dir, 'bad.json'), JSON.stringify({ component: 'nope-xyz' }));
      const r = run(['plan', '--figma', 'bad.json', '--json'], dir);
      expect(r.status).toBe(1);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.errors.length).toBeGreaterThan(0);
      expect(r.stderr.length).toBeGreaterThan(0);
      const plain = run(['plan', '--figma', 'bad.json'], dir);
      expect(plain.status).toBe(1);
      expect(plain.stdout).toBe('');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('tokens --cleanup --out=<file> --json -> JSON report on stdout, markdown file written', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-handler-json-'));
    try {
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      const r = run(['tokens', '--cleanup', '--out=report.md', '--json'], dir);
      expect(r.status).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.out).toBe(path.join(dir, 'report.md'));
      expect(parsed.totalTokens).toBeGreaterThan(0);
      expect(fs.readFileSync(path.join(dir, 'report.md'), 'utf-8').length).toBeGreaterThan(0);
      expect(r.stderr).toMatch(/토큰 정리 리포트/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('tokens --cleanup --out=- --json -> refused, stdout is the error object only', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-handler-json-'));
    try {
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      const r = run(['tokens', '--cleanup', '--out=-', '--json'], dir);
      expect(r.status).toBe(2);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toMatch(/--out=-/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('plain (no --json) handler errors keep stdout empty', () => {
    const r = run(['tokens']);
    expect(r.status).toBe(2);
    expect(r.stdout).toBe('');
    expect(r.stderr).toMatch(/tokens --audit/);
  }, 60_000);
});
