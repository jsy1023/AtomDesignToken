import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';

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
});
