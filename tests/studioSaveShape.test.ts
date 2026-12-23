// POST /api/studio/save accepted any object as `registry`: `{}` (or `[]`)
// normalized to zero components + default palette/status tokens and
// overwrote tokens/tokens.json behind a success response, and a
// shape-wrong `tokensJson` string was written verbatim (compile failure
// silently fell back to generated CSS). Same wipe class as POST /api/tokens.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-save-shape-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

async function startStudio(cwd: string): Promise<string> {
  const server = startLocalTokenStudio({ port: 0, cwd });
  servers.push(server);
  await new Promise<void>((resolve) => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

async function postSave(base: string, body: unknown) {
  const res = await fetch(`${base}/api/studio/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as { success?: boolean; error?: string } };
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop()!;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('POST /api/studio/save shape validation', () => {
  it('rejects shape-wrong registries without touching tokens.json', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const bodies: unknown[] = [
      { registry: {} },
      { registry: [] },
      { registry: { components: 'button', statusTokens: [], paletteVariables: [] } },
      { registry: { components: [], statusTokens: 'x', paletteVariables: [] } },
      { registry: { components: [42], statusTokens: [], paletteVariables: [] } },
    ];
    for (const body of bodies) {
      const { status, json } = await postSave(base, body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/registry/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects a shape-wrong tokensJson instead of writing it verbatim', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);

    for (const tokensJson of ['not json', '{"tokens":"x"}', '[]']) {
      const { status, json } = await postSave(base, { registry, tokensJson });
      expect(status, tokensJson).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/tokensJson/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects a CSS-injecting token value instead of falling back to unvalidated CSS', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const cssPath = path.join(dir, 'css', 'atom-ui.css');
    const beforeTokens = fs.readFileSync(tokensPath, 'utf-8');
    const beforeCss = fs.readFileSync(cssPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    const injected = '#fff; } body { display: none } /*';
    registry.paletteVariables = registry.paletteVariables.map((p) =>
      p.id === '--atom-palette-blue-600' ? { ...p, value: injected } : p
    );

    // The studio UI sends a client-generated cssString alongside the
    // registry; a compile failure must not silently write that
    // unvalidated CSS (or the injected tokens.json) behind success.
    const { status, json } = await postSave(base, {
      registry,
      cssString: `:root { --atom-palette-blue-600: ${injected}; }`,
    });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(beforeTokens);
    expect(fs.readFileSync(cssPath, 'utf-8')).toBe(beforeCss);
  });

  it('still saves a valid registry', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { registry } = loadProjectRegistry(dir);

    const { status, json } = await postSave(base, { registry });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
  });
});
