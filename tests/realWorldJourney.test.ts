// Sprint 5-1 (master directive 1218): real-world dogfooding journey.
//
// Existing coverage stops short of the shipped artifact: cliInit* drives
// src/cli.ts through tsx, mcpServer drives McpServer in-memory, and
// builtCliManifest only checks dist/cli.js help + `manifest --check`.
// Nothing proved that an external developer's first run — the built CLI
// in a fresh Vite-like project, then the MCP server over real stdio —
// works end to end without drift. This test walks exactly that journey:
//
//   init --mcp --no-browser -> doctor -> recipe login --apply
//   -> MCP get_project_status / validate_plan / generate_code_from_plan
//      / apply_theme (dryRun, then real)
//   -> check (0 errors)
//
// dist/ is a gitignored build artifact; rebuild when stale (same policy
// as builtCliManifest.test.ts) so the journey runs current code.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');
const BUILT_CLI = path.join(REPO, 'dist', 'cli.js');
const PKG_VERSION = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8')).version;

function newestInputMtime(dir: string): number {
  let newest = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') newest = Math.max(newest, newestInputMtime(full));
    } else if (/\.(ts|tsx|json|mjs)$/.test(entry.name)) {
      newest = Math.max(newest, fs.statSync(full).mtimeMs);
    }
  }
  return newest;
}

beforeAll(() => {
  const stale =
    !fs.existsSync(BUILT_CLI) ||
    Math.max(
      ...['src', 'lib', 'components'].map((d) => newestInputMtime(path.join(REPO, d))),
      fs.statSync(path.join(REPO, 'package.json')).mtimeMs,
    ) > fs.statSync(BUILT_CLI).mtimeMs;
  if (stale) {
    execFileSync('npm', ['run', 'build:lib'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 180_000,
      stdio: 'pipe',
    });
  }
}, 200_000);

const tempDirs: string[] = [];
afterAll(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

/** Run the built CLI in the fixture project; fail with output on non-zero. */
function runBuiltCli(cwd: string, step: string, args: string[]): string {
  const r = spawnSync(process.execPath, [BUILT_CLI, ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 120_000,
  });
  expect(r.status, `${step}: atomsystem ${args.join(' ')}\n${r.stdout}\n${r.stderr}`).toBe(0);
  return r.stdout;
}

interface McpFrame {
  id?: number;
  result?: {
    isError?: boolean;
    content?: Array<{ type: string; text: string }>;
    serverInfo?: { name: string; version: string };
    [key: string]: unknown;
  };
  error?: { code: number; message: string };
}

/** One real MCP stdio session against the built CLI; returns frames by id. */
function mcpSession(cwd: string, requests: Array<Record<string, unknown>>): Map<number, McpFrame> {
  const r = spawnSync(process.execPath, [BUILT_CLI, 'mcp', `--cwd=${cwd}`], {
    input: `${requests.map((q) => JSON.stringify(q)).join('\n')}\n`,
    encoding: 'utf-8',
    timeout: 120_000,
  });
  expect(r.status, `mcp session\n${r.stdout}\n${r.stderr}`).toBe(0);
  const frames = new Map<number, McpFrame>();
  for (const line of r.stdout.trim().split('\n').filter(Boolean)) {
    // stdout is protocol-only: every line must be a JSON-RPC frame.
    const frame = JSON.parse(line) as McpFrame;
    if (typeof frame.id === 'number') frames.set(frame.id, frame);
  }
  return frames;
}

function toolResult(frames: Map<number, McpFrame>, id: number, tool: string): any {
  const frame = frames.get(id);
  expect(frame, `missing MCP response for ${tool}`).toBeDefined();
  expect(frame!.error, `${tool}: ${JSON.stringify(frame!.error)}`).toBeUndefined();
  expect(frame!.result?.isError, `${tool} returned isError`).not.toBe(true);
  return JSON.parse(frame!.result!.content![0].text);
}

const rpc = (id: number, method: string, params: Record<string, unknown>) => ({
  jsonrpc: '2.0',
  id,
  method,
  params,
});
const call = (id: number, name: string, args: Record<string, unknown> = {}) =>
  rpc(id, 'tools/call', { name, arguments: args });

describe('real-world journey: built CLI + MCP stdio in a fresh Vite-like project', () => {
  it('init --mcp -> doctor -> recipe login --apply -> MCP tools -> check, 0 errors', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-journey-'));
    tempDirs.push(dir);

    // Minimal Vite React-TS shaped project, as `npm create vite` leaves it.
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify(
        {
          name: 'vite-app',
          private: true,
          version: '0.0.0',
          type: 'module',
          scripts: { dev: 'vite', build: 'tsc -b && vite build' },
          dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
          devDependencies: { '@vitejs/plugin-react': '^4.0.0', typescript: '^5.0.0', vite: '^6.0.0' },
        },
        null,
        2,
      ),
    );
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      '<div id="root"></div><script type="module" src="/src/main.tsx"></script>\n',
    );
    fs.writeFileSync(
      path.join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          baseUrl: '.',
          paths: { '@/*': ['./*'] },
        },
        include: ['src', 'components'],
      }),
    );
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/main.tsx'), 'import "./index.css";\n');
    fs.writeFileSync(path.join(dir, 'src/index.css'), '');

    // 1. init --mcp --no-browser
    runBuiltCli(dir, 'init', ['init', '--mcp', '--no-browser']);
    for (const file of ['tokens/tokens.json', 'css/atom-ui.css', 'atom.manifest.json', '.mcp.json']) {
      expect(fs.existsSync(path.join(dir, file)), `init created ${file}`).toBe(true);
    }
    const mcpConfig = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(mcpConfig.mcpServers.atomsystem.args).toContain('mcp');
    expect(fs.readFileSync(path.join(dir, 'src/index.css'), 'utf-8')).toContain('atom-ui.css');

    // 2. doctor: fresh init must be healthy, not just exit 0.
    const doctor = runBuiltCli(dir, 'doctor', ['doctor']);
    expect(doctor).toContain('fail 0');

    // 3. recipe login --apply installs the login components.
    runBuiltCli(dir, 'recipe', ['recipe', 'login', '--apply']);
    for (const file of ['Button.tsx', 'Input.tsx', 'Card.tsx', 'Checkbox.tsx']) {
      expect(fs.existsSync(path.join(dir, 'components/ui', file)), `recipe installed ${file}`).toBe(true);
    }

    // 4. MCP over real stdio: status, validate the installed login plan,
    //    generate React code from it.
    const plan = JSON.parse(fs.readFileSync(path.join(dir, 'templates/login.template.json'), 'utf-8'));
    const frames = mcpSession(dir, [
      rpc(1, 'initialize', {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'real-world-journey' },
      }),
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      call(2, 'get_project_status'),
      call(3, 'validate_plan', { plan }),
      call(4, 'generate_code_from_plan', { plan, format: 'react' }),
    ]);
    expect(frames.get(1)?.result?.serverInfo).toEqual({ name: 'atomsystem', version: PKG_VERSION });

    const status = toolResult(frames, 2, 'get_project_status');
    expect(status.registeredComponentsCount).toBeGreaterThan(0);
    expect(status.installedComponents).toEqual(expect.arrayContaining(['button', 'input', 'card']));
    expect(status.storedContentHash).toBe(status.contentHash);
    expect(status.aiInstructionsInSync).toBe(true);
    expect(status.themePresets.length).toBeGreaterThan(1);

    const validation = toolResult(frames, 3, 'validate_plan');
    expect(validation.valid, JSON.stringify(validation.errors)).toBe(true);
    expect(validation.errors).toEqual([]);

    const generated = toolResult(frames, 4, 'generate_code_from_plan');
    expect(generated.valid).toBe(true);
    expect(generated.code).toContain("from '@/components/ui/Button'");
    expect(generated.code).not.toMatch(/<button[\s>]/);

    // 5. apply_theme: dryRun writes nothing, real apply switches the
    //    active preset and leaves no manifest drift. A second MCP session
    //    also proves a restarted server sees the on-disk state.
    const target = status.themePresets.find((p: { id: string }) => p.id !== status.activeThemeId);
    expect(target, 'a non-active theme preset exists').toBeDefined();
    const tokensPath = path.join(dir, 'tokens/tokens.json');
    const hashBefore = crypto.createHash('sha256').update(fs.readFileSync(tokensPath)).digest('hex');

    const themeFrames = mcpSession(dir, [
      rpc(1, 'initialize', {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'real-world-journey' },
      }),
      call(2, 'apply_theme', { themeId: target.id, dryRun: true }),
      call(3, 'apply_theme', { themeId: target.id }),
      call(4, 'get_project_status'),
    ]);
    const dryRun = toolResult(themeFrames, 2, 'apply_theme dryRun');
    expect(dryRun.dryRun).toBe(true);
    // (Hash check happens after the session, so compare via the real
    // apply below: dryRun alone must not have been the thing that
    // switched the theme — previousThemeId proves the order.)
    const applied = toolResult(themeFrames, 3, 'apply_theme');
    expect(applied.dryRun).toBe(false);
    expect(applied.themeId).toBe(target.id);
    expect(applied.previousThemeId).toBe(status.activeThemeId);
    expect(applied.manifestDriftOk).toBe(true);

    const after = toolResult(themeFrames, 4, 'get_project_status after apply_theme');
    expect(after.activeThemeId).toBe(target.id);
    expect(after.storedContentHash).toBe(after.contentHash);
    expect(after.aiInstructionsInSync).toBe(true);
    const hashAfter = crypto.createHash('sha256').update(fs.readFileSync(tokensPath)).digest('hex');
    expect(hashAfter).not.toBe(hashBefore);

    // 6. check: the whole journey leaves the project drift-free.
    const check = runBuiltCli(dir, 'check', ['check']);
    expect(check).toContain('check 통과');
    const doctorAfter = runBuiltCli(dir, 'doctor after theme', ['doctor']);
    expect(doctorAfter).toContain('fail 0');
  }, 300_000);
});
