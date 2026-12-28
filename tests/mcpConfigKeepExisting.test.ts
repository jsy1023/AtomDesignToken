import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { mergeMcpConfig, writeMcpConfig } from '../src/mcp/handlers/config';

// Doctor passes a customized atomsystem entry (pnpm dlx, pinned version,
// --cwd pin, env) as healthy wiring, but mergeMcpConfig replaced that
// entry wholesale with the generic npx snippet: re-running
// `init --mcp` / `mcp --write-config` silently dropped the pin, the
// package-manager choice, and env behind a "merged" success. A valid
// existing entry is the user's wiring, not a stale default; only an
// entry that does not launch this project's server (the doctor repair
// case) may be replaced.
describe('mcp config keeps a valid existing atomsystem entry', () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-keep-'));

  it('writeMcpConfig keeps a customized valid entry byte-for-byte', () => {
    const dir = tmp();
    const original = JSON.stringify({
      mcpServers: {
        other: { command: 'other-cmd' },
        atomsystem: {
          command: 'pnpm',
          args: ['dlx', 'atomsystem@0.25.3', 'mcp', `--cwd=${dir}`],
          env: { ATOM_X: '1' },
        },
      },
    });
    fs.writeFileSync(path.join(dir, '.mcp.json'), original);
    const result = writeMcpConfig(dir);
    expect(result.created).toBe(false);
    expect(result.keptExisting).toBe(true);
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe(original);
  });

  it('mergeMcpConfig keeps a valid entry and other servers', () => {
    const dir = tmp();
    const merged = JSON.parse(
      mergeMcpConfig(
        JSON.stringify({
          mcpServers: {
            atomsystem: { command: 'npx', args: ['-y', 'atomsystem@latest', 'mcp'], env: { A: 'b' } },
          },
        }),
        { cwd: dir },
      ),
    );
    expect(merged.mcpServers.atomsystem.args).toContain('atomsystem@latest');
    expect(merged.mcpServers.atomsystem.env).toEqual({ A: 'b' });
  });

  it('an entry that does not launch this project is still repaired', () => {
    const dir = tmp();
    fs.writeFileSync(
      path.join(dir, '.mcp.json'),
      JSON.stringify({ mcpServers: { atomsystem: { command: 'echo', args: ['mcp'] } } }),
    );
    const result = writeMcpConfig(dir);
    expect(result.keptExisting).toBe(false);
    const merged = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(merged.mcpServers.atomsystem.command).toBe('npx');
  });

  it('an entry pinned to another project is still repaired', () => {
    const dir = tmp();
    const other = tmp();
    fs.writeFileSync(
      path.join(dir, '.mcp.json'),
      JSON.stringify({
        mcpServers: {
          atomsystem: { command: 'npx', args: ['-y', 'atomsystem', 'mcp', `--cwd=${other}`] },
        },
      }),
    );
    const result = writeMcpConfig(dir);
    expect(result.keptExisting).toBe(false);
    const merged = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(merged.mcpServers.atomsystem.args).not.toContain(`--cwd=${other}`);
  });

  it('pinCwd writes the --cwd pin print-config would emit', () => {
    const dir = tmp();
    writeMcpConfig(dir, { pinCwd: true });
    const merged = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(merged.mcpServers.atomsystem.args).toContain(`--cwd=${dir}`);
  });
});
