import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Encoding class audit (2026-12-27): authored JSON already decodes by BOM
 * (UTF-16LE/BE, UTF-8), but the AI instruction files (AGENTS.md etc.) were
 * still read as UTF-8. A guide saved by PowerShell 5.1 (UTF-16LE default)
 * had its hand-written rules turned into NUL/replacement garbage by
 * `instructions --write`, which then reported success and `--check`
 * passed on the corrupted file — the AI agent reading it never sees the
 * designer's rules. Instruction reads now decode by BOM like JSON; a
 * write normalizes to UTF-8 while preserving the hand-written text.
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const dirs: string[] = [];
const utf16le = (text: string) =>
  Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });
const initialized = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-utf16-instructions-'));
  dirs.push(dir);
  const r = run(['init', '--yes', '--no-browser', '--no-tailwind', '--preset=none'], dir);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('UTF-16 AI instruction files', () => {
  it('--write preserves hand-written UTF-16 rules instead of corrupting them', () => {
    const dir = initialized();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), utf16le('# 내 규칙\n항상 한국어로 답해\n'));
    const r = run(['instructions', '--write'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const bytes = fs.readFileSync(path.join(dir, 'AGENTS.md'));
    expect(bytes.includes(0)).toBe(false);
    const text = bytes.toString('utf-8');
    expect(text).toContain('# 내 규칙');
    expect(text).toContain('항상 한국어로 답해');
    expect(text).toContain('BEGIN atomsystem:generated');
    const check = run(['instructions', '--check'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  }, 60_000);

  it('--check accepts an in-sync block saved as UTF-16', () => {
    const dir = initialized();
    const agents = path.join(dir, 'AGENTS.md');
    fs.writeFileSync(agents, utf16le(fs.readFileSync(agents, 'utf-8')));
    const check = run(['instructions', '--check'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  }, 60_000);
});
