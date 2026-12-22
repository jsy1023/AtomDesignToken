import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { McpServer } from '../src/mcp/server';

const REPO = process.cwd();
const CLI = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-malformed-writers-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const run = (dir: string, args: string[]) =>
  runCli([CLI, ...args], { cwd: dir, encoding: 'utf-8', timeout: 30000 });

// Pattern audit (2026-12-21): manifest-only gates now refuse a malformed
// SSOT, but the writers that regenerate the manifest did not. add,
// recipe --apply, init and skill install all exited 0 and rewrote
// atom.manifest.json / AI guides from the baseline registry (custom
// tokens silently dropped), doctor --fix regenerated the manifest the
// same way, and MCP install_components did too. The broken-but-
// recoverable tokens/tokens.json must block every such write up front.
describe('manifest-regenerating writers refuse a malformed SSOT before writing', () => {
  const seed = () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '[1,2]');
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    return dir;
  };
  const manifestOf = (dir: string) => fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8');

  it('add / recipe --apply / init / skill install exit 2 and write nothing', () => {
    const cases: Array<{ args: string[]; absent: string }> = [
      { args: ['add', 'button'], absent: 'components' },
      { args: ['recipe', 'landing-saas', '--apply'], absent: 'components' },
      { args: ['init', '--no-tailwind'], absent: 'AGENTS.md' },
      { args: ['skill', 'install'], absent: 'AGENTS.md' },
    ];
    for (const { args, absent } of cases) {
      const dir = seed();
      const before = manifestOf(dir);
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(2);
      expect(result.stdout + result.stderr, args.join(' ')).toContain('tokens/tokens.json');
      expect(result.stdout + result.stderr, args.join(' ')).toMatch(/malformed/i);
      expect(manifestOf(dir), args.join(' ')).toBe(before);
      expect(fs.existsSync(path.join(dir, absent)), args.join(' ')).toBe(false);
      expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe('[1,2]');
    }
  });

  it('doctor --fix reports the failure without regenerating the manifest from defaults', () => {
    const dir = seed();
    const before = manifestOf(dir);
    const result = run(dir, ['doctor', '--fix']);
    expect(result.status).toBe(1);
    expect(manifestOf(dir)).toBe(before);
  });

  it('MCP install_components errors and installs nothing (dryRun still plans)', () => {
    const dir = seed();
    const before = manifestOf(dir);
    const call = (args: Record<string, unknown>): any => {
      const lines: string[] = [];
      const server = new McpServer({ cwd: dir, write: (line) => lines.push(line), log: () => {} });
      server.feed(`${JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'install_components', arguments: args },
      })}\n`);
      server.flush();
      return JSON.parse(lines[0]).result;
    };
    expect(call({ ids: ['button'], dryRun: true }).isError).toBeFalsy();
    const result = call({ ids: ['button'] });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('tokens/tokens.json');
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    expect(manifestOf(dir)).toBe(before);
  });

  // Residual of the same pattern: a tokens.json whose theme presets are
  // intact but whose palette shape is broken passed every theme check,
  // so `theme --set` / MCP apply_theme exited 0, recompiled the CSS and
  // resynced atom.manifest.json + AI guides from the baseline registry.
  it('theme --set and MCP apply_theme refuse a shape-broken SSOT before writing', () => {
    const seedTheme = () => {
      const dir = tmp();
      fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
      const doc = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
      doc.palette.color = 'broken';
      fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc, null, 2));
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      return { dir, active: doc.theme.activeThemeId as string, other: Object.keys(doc.theme.presets).find((id) => id !== doc.theme.activeThemeId)! };
    };

    const cli = seedTheme();
    const cliBefore = manifestOf(cli.dir);
    const cliTokens = fs.readFileSync(path.join(cli.dir, 'tokens', 'tokens.json'), 'utf-8');
    const set = run(cli.dir, ['theme', `--set=${cli.other}`]);
    expect(set.status).toBe(2);
    expect(set.stdout + set.stderr).toContain('tokens/tokens.json');
    expect(set.stdout + set.stderr).toMatch(/malformed/i);
    expect(fs.readFileSync(path.join(cli.dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(cliTokens);
    expect(manifestOf(cli.dir)).toBe(cliBefore);
    expect(fs.existsSync(path.join(cli.dir, 'css'))).toBe(false);

    const mcp = seedTheme();
    const mcpBefore = manifestOf(mcp.dir);
    const call = (args: Record<string, unknown>): any => {
      const lines: string[] = [];
      const server = new McpServer({ cwd: mcp.dir, write: (line) => lines.push(line), log: () => {} });
      server.feed(`${JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'apply_theme', arguments: args },
      })}\n`);
      server.flush();
      return JSON.parse(lines[0]).result;
    };
    expect(call({ themeId: mcp.other, dryRun: true }).isError).toBeFalsy();
    const applied = call({ themeId: mcp.other });
    expect(applied.isError).toBe(true);
    expect(JSON.stringify(applied)).toContain('tokens/tokens.json');
    expect(JSON.parse(fs.readFileSync(path.join(mcp.dir, 'tokens', 'tokens.json'), 'utf-8')).theme.activeThemeId).toBe(mcp.active);
    expect(manifestOf(mcp.dir)).toBe(mcpBefore);
    expect(fs.existsSync(path.join(mcp.dir, 'css'))).toBe(false);
  });

  it('init --force still replaces a malformed SSOT when explicitly asked', () => {
    const dir = seed();
    const result = run(dir, ['init', '--no-tailwind', '--force']);
    expect(result.status).toBe(0);
    expect(() => JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'))).not.toThrow();
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).not.toBe('[1,2]');
  });
});
