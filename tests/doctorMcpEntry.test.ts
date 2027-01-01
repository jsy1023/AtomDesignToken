import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';
import { writeMcpConfig } from '../src/mcp/handlers/config';

function mcpCheck(entry: unknown, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-mcp-'))) {
  fs.writeFileSync(
    path.join(dir, '.mcp.json'),
    JSON.stringify({ mcpServers: { atomsystem: entry, mine: { command: 'mine' } } }),
  );
  return { dir, check: runDoctorChecks(dir).find((c) => c.id === 'mcp-config')! };
}

describe('doctor .mcp.json atomsystem entry', () => {
  it('does not pass an entry that merely contains the word mcp', () => {
    for (const entry of [
      { command: 'echo', args: ['mcp'] },
      { command: 'npx', args: ['-y', 'other-tool', 'mcp'] },
      { command: 'npx', args: ['-y', 'atomsystem', 'check'] },
      { command: 'atomsystem', args: ['mcp', '--print-config'] },
      { command: 'atomsystem', args: 'mcp' },
      { command: 'atomsystem', args: ['mcp', 42] },
      'npx atomsystem mcp',
    ]) {
      const { check } = mcpCheck(entry);
      expect(check.status, JSON.stringify(entry)).toBe('warn');
      expect(check.fixable, JSON.stringify(entry)).toBe(true);
    }
  });

  it('does not pass an entry pinned to a different project directory', () => {
    const { check } = mcpCheck({
      command: 'npx',
      args: ['-y', 'atomsystem', 'mcp', '--cwd=/some/other/project'],
    });
    expect(check.status).toBe('warn');
    expect(check.detail).toContain('/some/other/project');
  });

  it('passes real atomsystem mcp invocations', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-mcp-'));
    for (const entry of [
      { command: 'npx', args: ['-y', 'atomsystem', 'mcp'] },
      { command: 'npx', args: ['atomsystem@0.25.3', 'mcp', `--cwd=${dir}`] },
      { command: 'atomsystem', args: ['mcp'] },
      { command: 'pnpm', args: ['dlx', 'atomsystem', 'mcp'] },
      { command: 'node', args: ['node_modules/atomsystem/dist/cli.js', 'mcp'] },
    ]) {
      const { check } = mcpCheck(entry, dir);
      expect(check.status, JSON.stringify(entry)).toBe('pass');
    }
  });

  // A local build launched by path has no `atomsystem` path segment
  // (the checkout folder is whatever the user named it), so doctor
  // judged it "not this project's server" and --fix replaced the
  // entry, env included, with the published npx snippet.
  it('passes a local atomsystem build launched by script path and keeps it on write', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-mcp-'));
    const pkgDir = path.join(dir, 'my-checkout');
    fs.mkdirSync(path.join(pkgDir, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name: 'atomsystem' }));
    fs.writeFileSync(path.join(pkgDir, 'dist', 'cli.js'), '// local build\n');
    const entry = {
      command: 'node',
      args: [path.join(pkgDir, 'dist', 'cli.js'), 'mcp', `--cwd=${dir}`],
      env: { MY_FLAG: '1' },
    };
    const { check } = mcpCheck(entry, dir);
    expect(check.status).toBe('pass');
    const before = fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8');
    expect(writeMcpConfig(dir).keptExisting).toBe(true);
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe(before);
  });

  it('still repairs a node script from another package', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-mcp-'));
    const pkgDir = path.join(dir, 'other-tool');
    fs.mkdirSync(path.join(pkgDir, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name: 'other-tool' }));
    fs.writeFileSync(path.join(pkgDir, 'dist', 'cli.js'), '// other\n');
    const { check } = mcpCheck(
      { command: 'node', args: [path.join(pkgDir, 'dist', 'cli.js'), 'mcp'] },
      dir,
    );
    expect(check.status).toBe('warn');
    expect(check.fixable).toBe(true);
  });
});
