import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (argv: string[]) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-json-validation-'));
  try {
    return runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

// General inspection (2026-12-22): handler-level --json reports emit
// {ok:false,error} on stdout, but the central validation layer
// (unknown command/flag, bad flag value, mode-only flag, unexpected
// positional) printed only to stderr and left stdout empty, so an
// agent appending --json uniformly got unparseable output exactly
// when it mistyped something. Validation errors must carry the same
// {ok:false,error} object on stdout while keeping the human stderr.
describe('CLI validation errors with --json', () => {
  it.each([
    [['chek', '--json'], 'Unknown command "chek"'],
    [['init', '--bogus', '--json'], 'Unknown flag "--bogus" for "init"'],
    [['bundle', '--budget=abc', '--json'], 'Flag "--budget" needs'],
    [['instructions', '--target=nope', '--json'], 'Flag "--target" needs one of'],
    [['ci', 'bogus', '--json'], 'Unknown ci command "bogus"'],
    [['theme', '--json'], 'Flag "--json" only works with'],
  ])('%j emits one parseable {ok:false,error} object', (argv, fragment) => {
    const r = run(argv as string[]);
    expect(r.status).toBe(2);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(false);
    expect(report.error).toContain(fragment);
    expect(r.stderr).toContain(fragment);
  });

  it('unknown command keeps its suggestion in the JSON report', () => {
    const r = run(['chek', '--json']);
    expect(JSON.parse(r.stdout).suggestion).toBe('check');
  });

  it('without --json stdout stays empty and stderr keeps the human error', () => {
    const r = run(['init', '--bogus']);
    expect(r.status).toBe(2);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain('Unknown flag "--bogus" for "init"');
  });
});
