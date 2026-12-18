// Built-in MCP server (Phase 1): protocol frames, all 10 tools, 3
// resources, error cases, live SSOT re-reads, and .mcp.json config merge.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';
import { MCP_RESOURCES, MCP_TOOLS, mergeMcpConfig } from '../src/mcp/tools';

const REPO = process.cwd();
let fixture: string;

function copyFixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  return dir;
}

interface Frame {
  id?: number;
  result?: any;
  error?: { code: number; message: string };
}

/** Drive the server in-memory; returns parsed response frames in order. */
function rpc(cwd: string, requests: Array<Record<string, unknown>>): Frame[] {
  const lines: string[] = [];
  const server = new McpServer({ cwd, write: (line) => lines.push(line), log: () => {} });
  for (const request of requests) server.feed(`${JSON.stringify(request)}\n`);
  server.flush();
  return lines.map((line) => JSON.parse(line));
}

function callTool(cwd: string, name: string, args: Record<string, unknown> = {}): any {
  const [frame] = rpc(cwd, [
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
  ]);
  expect(frame.error).toBeUndefined();
  return frame.result;
}

const VALID_PLAN = {
  id: 'mcp-demo',
  name: 'MCP demo',
  root: {
    component: 'card',
    children: [{ component: 'button', props: { variant: 'primary', children: '확인' } }],
  },
};

beforeAll(() => {
  fixture = copyFixture();
});
afterAll(() => {
  fs.rmSync(fixture, { recursive: true, force: true });
});

describe('MCP protocol', () => {
  it('initialize negotiates the protocol version and advertises tools/resources', () => {
    const [frame] = rpc(fixture, [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test' } },
      },
    ]);
    expect(frame.result.protocolVersion).toBe('2025-03-26');
    expect(frame.result.serverInfo.name).toBe('atomsystem');
    expect(frame.result.capabilities).toHaveProperty('tools');
    expect(frame.result.capabilities).toHaveProperty('resources');
  });

  it('unknown protocol versions fall back, notifications get no reply, ping works', () => {
    const frames = rpc(fixture, [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'ping' },
    ]);
    expect(frames).toHaveLength(2);
    expect(frames[0].result.protocolVersion).toBe('2024-11-05');
    expect(frames[1].result).toEqual({});
  });

  it('parse errors, invalid requests and unknown methods are JSON-RPC errors', () => {
    const lines: string[] = [];
    const server = new McpServer({ cwd: fixture, write: (l) => lines.push(l), log: () => {} });
    server.feed('not json\n');
    server.feed('{"jsonrpc":"1.0","id":7,"method":"ping"}\n');
    server.feed('{"jsonrpc":"2.0","id":8,"method":"nope/nope"}\n');
    const frames = lines.map((l) => JSON.parse(l));
    expect(frames[0].error.code).toBe(-32700);
    expect(frames[1].error.code).toBe(-32600);
    expect(frames[1].id).toBe(7);
    expect(frames[2].error.code).toBe(-32601);
  });

  it('tools/list exposes exactly the 10 tools with input schemas', () => {
    const [frame] = rpc(fixture, [{ jsonrpc: '2.0', id: 1, method: 'tools/list' }]);
    const names = frame.result.tools.map((t: any) => t.name);
    expect(names).toEqual([
      'get_project_status',
      'list_components',
      'get_component_spec',
      'search_tokens',
      'list_recipes',
      'get_recipe',
      'validate_plan',
      'fix_plan',
      'generate_code_from_plan',
      'audit_project',
    ]);
    for (const tool of frame.result.tools) {
      expect(tool.description.length).toBeGreaterThan(10);
      expect(tool.inputSchema.type).toBe('object');
    }
    expect(MCP_TOOLS).toHaveLength(10);
  });
});

describe('MCP tools', () => {
  it('get_project_status reports manifest, components, drift and studio URL', () => {
    const result = callTool(fixture, 'get_project_status');
    const status = result.structuredContent;
    expect(status.registeredComponentsCount).toBe(43);
    expect(status.contentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(status.studioDefaultUrl).toBe('http://localhost:4000');
    expect(status.manifestDrift).toHaveProperty('ok');
    expect(typeof status.aiInstructionsInSync).toBe('boolean');
    expect(JSON.parse(result.content[0].text)).toEqual(status);
  });

  it('list_components filters by query/category/installedOnly', () => {
    const all = callTool(fixture, 'list_components').structuredContent;
    expect(all.total).toBe(43);
    const buttons = callTool(fixture, 'list_components', { query: 'button' }).structuredContent;
    expect(buttons.components.map((c: any) => c.id)).toContain('button');
    expect(buttons.components[0].installCommand).toMatch(/^npx atomsystem add /);
    const installed = callTool(fixture, 'list_components', { installedOnly: true }).structuredContent;
    expect(installed.components.every((c: any) => c.installed)).toBe(true);
  });

  it('get_component_spec returns bound tokens, deps, example and install command', () => {
    const spec = callTool(fixture, 'get_component_spec', { id: 'button' }).structuredContent;
    expect(spec.id).toBe('button');
    expect(spec.variants).toContain('primary');
    expect(spec.boundTokens.length).toBeGreaterThan(0);
    expect(spec.boundTokens[0]).toHaveProperty('token');
    expect(spec.exampleCode).toContain('Button');
    expect(spec.installCommand).toBe('npx atomsystem add button');
    const missing = callTool(fixture, 'get_component_spec', { id: 'nope' });
    expect(missing.isError).toBe(true);
    expect(missing.structuredContent.error).toContain('Unknown component');
  });

  it('search_tokens returns css vars with resolved values', () => {
    const result = callTool(fixture, 'search_tokens', { query: 'primary' }).structuredContent;
    expect(result.total).toBeGreaterThan(0);
    const primary = result.tokens.find((t: any) => t.id === '--atom-color-primary');
    expect(primary).toBeTruthy();
    expect(primary.cssVar).toBe('var(--atom-color-primary)');
    expect(primary.resolvedValue).toMatch(/^#/);
  });

  it('list_recipes / get_recipe expose the 6 recipes with template + code', () => {
    const list = callTool(fixture, 'list_recipes').structuredContent;
    expect(list.recipes).toHaveLength(6);
    expect(list.recipes.map((r: any) => r.id)).toContain('login');
    const login = callTool(fixture, 'get_recipe', { id: 'login' }).structuredContent;
    expect(login.templateId).toBe('login');
    expect(login.requiredComponents).toContain('input');
    expect(login.template.root).toBeTruthy();
    expect(login.generatedCode).toContain('export function');
    expect(login.installCommand).toBe('npx atomsystem recipe login --apply');
    expect(callTool(fixture, 'get_recipe', { id: 'nope' }).isError).toBe(true);
  });

  it('validate_plan accepts registered plans and rejects off-system ones', () => {
    const ok = callTool(fixture, 'validate_plan', { plan: VALID_PLAN }).structuredContent;
    expect(ok.valid).toBe(true);
    expect(ok.nodeCount).toBe(2);
    const bad = callTool(fixture, 'validate_plan', {
      plan: { id: 'x', name: 'x', root: { component: 'invented-widget' } },
    }).structuredContent;
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
    expect(callTool(fixture, 'validate_plan', {}).isError).toBe(true);
  });

  it('fix_plan repairs a unique typo and reports remaining errors', () => {
    const fixed = callTool(fixture, 'fix_plan', {
      plan: { id: 'x', name: 'x', root: { component: 'buton', props: { children: '확인' } } },
    }).structuredContent;
    expect(fixed.fixedPlan.root.component).toBe('button');
    expect(fixed.changes.length).toBeGreaterThan(0);
  });

  it('generate_code_from_plan only emits code for valid plans', () => {
    const ok = callTool(fixture, 'generate_code_from_plan', { plan: VALID_PLAN }).structuredContent;
    expect(ok.valid).toBe(true);
    expect(ok.code).toContain('<Button');
    const bad = callTool(fixture, 'generate_code_from_plan', {
      plan: { id: 'x', name: 'x', root: { component: 'invented-widget' } },
    });
    expect(bad.isError).toBe(true);
    expect(bad.structuredContent.valid).toBe(false);
    expect(bad.structuredContent.code).toBeUndefined();
    const html = callTool(fixture, 'generate_code_from_plan', { plan: VALID_PLAN, format: 'html' });
    expect(html.isError).toBeFalsy();
    expect(html.structuredContent.code).toContain('data-atom-component="button"');
    const vue = callTool(fixture, 'generate_code_from_plan', { plan: VALID_PLAN, format: 'vue' });
    expect(vue.structuredContent.code).toContain('<template>');
    const badFormat = callTool(fixture, 'generate_code_from_plan', { plan: VALID_PLAN, format: 'svelte' });
    expect(badFormat.isError).toBe(true);
    expect(badFormat.structuredContent.error).toContain('not supported');
  });

  it('audit_project summarizes hardcoding, contrast, unused tokens and drift', () => {
    fs.mkdirSync(path.join(fixture, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(fixture, 'src/bad.tsx'),
      'export const Bad = () => <div style={{ color: "#3182f6" }} />;\n',
    );
    const audit = callTool(fixture, 'audit_project', { targetDir: 'src' }).structuredContent;
    expect(audit.hardcoded.scannedFiles).toBe(1);
    expect(audit.hardcoded.totalMatches).toBeGreaterThan(0);
    expect(audit.contrast.pairs.length).toBeGreaterThan(0);
    expect(audit.tokens.totalTokens).toBeGreaterThan(0);
    expect(audit.manifestDrift).toHaveProperty('changedPaths');
    expect(callTool(fixture, 'audit_project', { targetDir: '../outside' }).isError).toBe(true);
  });

  it('unknown tools are tool errors, not protocol errors', () => {
    const result = callTool(fixture, 'nope_tool');
    expect(result.isError).toBe(true);
    expect(result.structuredContent.error).toContain('Unknown tool');
  });

  it('token edits are visible without restarting the server', () => {
    const before = callTool(fixture, 'search_tokens', { query: '--atom-color-primary' })
      .structuredContent.tokens.find((t: any) => t.id === '--atom-color-primary');
    const statusBefore = callTool(fixture, 'get_project_status').structuredContent;

    const tokensPath = path.join(fixture, 'tokens/tokens.json');
    const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    // primary resolves through the palette; change the palette step it uses.
    const semantic = tokens.theme.semantic.primary.$value as string;
    const ref = semantic.match(/^\{(.+)\}$/)?.[1].split('.') ?? [];
    let node: any = tokens;
    for (const part of ref) node = node[part];
    node.$value = '#123456';
    fs.writeFileSync(tokensPath, JSON.stringify(tokens, null, 2));

    const after = callTool(fixture, 'search_tokens', { query: '--atom-color-primary' })
      .structuredContent.tokens.find((t: any) => t.id === '--atom-color-primary');
    expect(after.resolvedValue).toBe('#123456');
    expect(after.resolvedValue).not.toBe(before.resolvedValue);
    const statusAfter = callTool(fixture, 'get_project_status').structuredContent;
    expect(statusAfter.contentHash).not.toBe(statusBefore.contentHash);
    expect(statusAfter.manifestDrift.changedPaths).toContain('tokens/tokens.json');
  });
});

describe('MCP resources', () => {
  it('resources/list + read serve manifest, tokens and guidelines', () => {
    const [list] = rpc(fixture, [{ jsonrpc: '2.0', id: 1, method: 'resources/list' }]);
    expect(list.result.resources.map((r: any) => r.uri)).toEqual([
      'atomsystem://manifest',
      'atomsystem://tokens',
      'atomsystem://guidelines',
    ]);
    expect(MCP_RESOURCES).toHaveLength(3);

    const read = (uri: string) =>
      rpc(fixture, [{ jsonrpc: '2.0', id: 2, method: 'resources/read', params: { uri } }])[0];
    const manifest = read('atomsystem://manifest');
    expect(manifest.result.contents[0].mimeType).toBe('application/json');
    expect(JSON.parse(manifest.result.contents[0].text).components).toHaveLength(43);
    const tokens = read('atomsystem://tokens');
    expect(JSON.parse(tokens.result.contents[0].text)).toHaveProperty('theme');
    const guidelines = read('atomsystem://guidelines');
    expect(guidelines.result.contents[0].mimeType).toBe('text/markdown');
    expect(guidelines.result.contents[0].text).toContain('button');
    expect(read('atomsystem://nope').error?.code).toBe(-32602);
  });
});

describe('MCP config + CLI', () => {
  it('mergeMcpConfig preserves other servers and refuses malformed JSON', () => {
    const merged = JSON.parse(
      mergeMcpConfig(JSON.stringify({ mcpServers: { other: { command: 'x' } }, theme: 'dark' })),
    );
    expect(merged.mcpServers.other.command).toBe('x');
    expect(merged.mcpServers.atomsystem.args).toContain('mcp');
    expect(merged.theme).toBe('dark');
    expect(() => mergeMcpConfig('{broken')).toThrow();
    expect(JSON.parse(mergeMcpConfig(null)).mcpServers.atomsystem.command).toBe('npx');
  });

  it('CLI mcp --print-config / --write-config work and stdout stays clean', () => {
    const tsx = path.join(REPO, 'node_modules/.bin/tsx');
    const printed = spawnSync(tsx, ['src/cli.ts', 'mcp', '--print-config'], {
      cwd: REPO,
      encoding: 'utf-8',
    });
    expect(printed.status).toBe(0);
    expect(JSON.parse(printed.stdout).mcpServers.atomsystem.args).toContain('mcp');

    const dir = copyFixture();
    try {
      fs.writeFileSync(
        path.join(dir, '.mcp.json'),
        JSON.stringify({ mcpServers: { keep: { command: 'keep-me' } } }),
      );
      const written = spawnSync(tsx, ['src/cli.ts', 'mcp', '--write-config', `--cwd=${dir}`], {
        cwd: REPO,
        encoding: 'utf-8',
      });
      expect(written.status).toBe(0);
      const config = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
      expect(config.mcpServers.keep.command).toBe('keep-me');
      expect(config.mcpServers.atomsystem).toBeTruthy();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('CLI stdio server answers frames; stdout is protocol-only', () => {
    const tsx = path.join(REPO, 'node_modules/.bin/tsx');
    const input = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'list_recipes', arguments: {} },
      },
    ]
      .map((frame) => JSON.stringify(frame))
      .join('\n');
    const run = spawnSync(tsx, ['src/cli.ts', 'mcp', `--cwd=${fixture}`], {
      cwd: REPO,
      input: `${input}\n`,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(run.status).toBe(0);
    const frames = run.stdout.trim().split('\n').map((line) => JSON.parse(line));
    expect(frames).toHaveLength(2);
    expect(frames[1].result.structuredContent.recipes).toHaveLength(6);
    expect(run.stderr).toContain('protocol-only');
    expect(run.stdout).not.toContain('protocol-only');
  });
});
