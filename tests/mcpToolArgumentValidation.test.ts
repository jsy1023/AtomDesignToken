// MCP tools advertise strict input schemas (additionalProperties: false,
// boolean dryRun/force/fix), but the server never validated arguments
// against them: a typo'd "dryrun" or a string "true" was silently treated
// as dryRun=false, so a preview call actually wrote files.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { callMcpTool } from '../src/mcp/tools';
import { McpServer } from '../src/mcp/server';

const REPO = process.cwd();
const dirs: string[] = [];

function copyFixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-args-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('MCP tool argument validation', () => {
  it('a typo’d dryrun flag is rejected instead of installing for real', () => {
    const dir = copyFixture();
    expect(() =>
      callMcpTool(dir, 'install_components', { ids: ['button'], dryrun: true }),
    ).toThrow(/Unknown argument "dryrun".*Did you mean "dryRun"\?/);
    expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);
  });

  it('a string dryRun is rejected instead of writing', () => {
    const dir = copyFixture();
    expect(() =>
      callMcpTool(dir, 'install_components', { ids: ['button'], dryRun: 'true' }),
    ).toThrow(/"dryRun" must be a boolean/);
    expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);
  });

  it('mistyped execution flags are rejected on every writing tool', () => {
    const dir = copyFixture();
    expect(() => callMcpTool(dir, 'apply_theme', { themeId: 'x', dryRun: 1 })).toThrow(
      /"dryRun" must be a boolean/,
    );
    expect(() => callMcpTool(dir, 'run_doctor', { fix: 'true' })).toThrow(
      /"fix" must be a boolean/,
    );
    expect(() =>
      callMcpTool(dir, 'install_components', { ids: ['button'], force: 'yes' }),
    ).toThrow(/"force" must be a boolean/);
  });

  it('mistyped read arguments are rejected instead of silently ignored', () => {
    const dir = copyFixture();
    expect(() => callMcpTool(dir, 'list_components', { installedOnly: 'true' })).toThrow(
      /"installedOnly" must be a boolean/,
    );
    expect(() => callMcpTool(dir, 'search_tokens', { limit: '5' })).toThrow(
      /"limit" must be an integer/,
    );
    expect(() => callMcpTool(dir, 'search_tokens', { limit: -1 })).toThrow(/"limit"/);
    expect(() => callMcpTool(dir, 'get_feedback_report', { threshold: 0 })).toThrow(
      /"threshold"/,
    );
    expect(() => callMcpTool(dir, 'list_components', { catgory: 'form' })).toThrow(
      /Unknown argument "catgory"/,
    );
  });

  it('non-object arguments are rejected by the server instead of coerced to {}', () => {
    const dir = copyFixture();
    const lines: string[] = [];
    const server = new McpServer({ cwd: dir, write: (line) => lines.push(line), log: () => {} });
    server.feed(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'run_doctor', arguments: 'fix' },
      })}\n`,
    );
    const frame = JSON.parse(lines[0]);
    expect(frame.result.isError).toBe(true);
    expect(JSON.stringify(frame.result)).toContain('arguments');
  });

  it('prompt arguments are validated too: a typo’d recipeId is not dropped', () => {
    const dir = copyFixture();
    const lines: string[] = [];
    const server = new McpServer({ cwd: dir, write: (line) => lines.push(line), log: () => {} });
    server.feed(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'prompts/get',
        params: { name: 'build_screen_from_recipe', arguments: { recipeid: 'login' } },
      })}\n`,
    );
    const frame = JSON.parse(lines[0]);
    expect(frame.error?.message).toContain('Unknown argument "recipeid"');
    expect(frame.error?.message).toContain('recipeId');
  });

  it('valid arguments still work, including a real dryRun preview', () => {
    const dir = copyFixture();
    const { payload, isError } = callMcpTool(dir, 'install_components', {
      ids: ['button'],
      dryRun: true,
    });
    expect(isError).toBe(false);
    expect((payload as { dryRun: boolean }).dryRun).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);
    expect(callMcpTool(dir, 'search_tokens', { query: 'primary', limit: 5 }).isError).toBe(false);
  });
});
