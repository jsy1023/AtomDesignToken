import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): every write command (init/add/submit/
 * register/sync/skill install/build:tokens/theme --set) accepts --json,
 * but `mcp --write-config` — the setup write an agent runs to wire itself
 * into a project — rejected it as an unknown flag (exit 2), so callers
 * had to parse the human log to learn whether .mcp.json was created or
 * merged, and where.
 */
const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-json-'));
  dirs.push(dir);
  return dir;
};
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('mcp --write-config --json machine-readable report', () => {
  it('creates .mcp.json and emits one JSON object; human log on stderr', () => {
    const dir = tmp();
    const r = run(['mcp', '--write-config', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.created).toBe(true);
    expect(parsed.path).toBe(path.join(dir, '.mcp.json'));
    const doc = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(doc.mcpServers.atomsystem.command).toBe('npx');
    expect(r.stderr).toContain('MCP config created');
  }, 60_000);

  it('merging into an existing .mcp.json reports created:false and keeps other servers', () => {
    const dir = tmp();
    fs.writeFileSync(
      path.join(dir, '.mcp.json'),
      JSON.stringify({ mcpServers: { other: { command: 'other' } } }),
    );
    const r = run(['mcp', '--write-config', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.created).toBe(false);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(doc.mcpServers.other.command).toBe('other');
    expect(doc.mcpServers.atomsystem).toBeDefined();
  }, 60_000);

  it('malformed existing .mcp.json emits {ok:false,error} and exits 2 without overwriting', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, '.mcp.json'), '{broken');
    const r = run(['mcp', '--write-config', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(typeof parsed.error).toBe('string');
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe('{broken');
  }, 60_000);

  it('--json without --write-config/--print-config is a usage error (stdio server stays clean)', () => {
    const dir = tmp();
    const r = run(['mcp', '--json'], dir);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('--write-config');
  }, 60_000);

  it('--print-config --json still prints only the config snippet', () => {
    const dir = tmp();
    const r = run(['mcp', '--print-config', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.mcpServers.atomsystem.command).toBe('npx');
    expect(fs.existsSync(path.join(dir, '.mcp.json'))).toBe(false);
  }, 60_000);
});
