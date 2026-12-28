import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Encoding class audit (2026-12-27): authored files decode by BOM
 * (UTF-16LE/BE, UTF-8), but a Korean Windows editor saving CP949/EUC-KR
 * (no BOM, invalid UTF-8) fell through to a latin1 byte mapping, so
 * `instructions --write` rewrote the designer's hand-written rules as
 * mojibake and still reported success — silent data loss, and the AI
 * agent reading AGENTS.md never sees the rules. Invalid UTF-8 now
 * retries as EUC-KR before giving up; writes normalize to UTF-8.
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const dirs: string[] = [];
// "# 내 규칙\n항상 한국어로 답해\n" encoded as CP949.
const cp949Rules = Buffer.from(
  '2320b3bb20b1d4c4a20ac7d7bbf320c7d1b1b9beeeb7ce20b4e4c7d80a',
  'hex',
);
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });
const initialized = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cp949-instructions-'));
  dirs.push(dir);
  const r = run(['init', '--yes', '--no-browser', '--no-tailwind', '--preset=none'], dir);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('CP949 AI instruction files', () => {
  it('--write preserves hand-written CP949 rules instead of mojibake', () => {
    const dir = initialized();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), cp949Rules);
    const r = run(['instructions', '--write'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const text = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8');
    expect(text).toContain('# 내 규칙');
    expect(text).toContain('항상 한국어로 답해');
    expect(text).toContain('BEGIN atomsystem:generated');
    const check = run(['instructions', '--check'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  }, 60_000);
});
