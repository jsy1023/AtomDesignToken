import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  spawnSync('npx', ['tsx', cli, ...args], { cwd, encoding: 'utf-8' });

describe('CLI error messages are actionable', () => {
  it('unknown add item suggests the closest name and exits 2', () => {
    const r = run(['add', 'buton']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "button"?');
    expect(r.stderr).toContain('npx atomsystem add button');
  });

  it('add without a name exits 2 with an example', () => {
    const r = run(['add']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('add button');
  });

  it('missing manifest suggests generating it first', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const r = run(['tokens', '--audit'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('npx atomsystem manifest');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('invalid bundle budget explains the expected form', () => {
    const r = run(['bundle', '--budget=abc']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--budget=50');
  });
});
