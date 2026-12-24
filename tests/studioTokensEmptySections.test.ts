// Shape validation alone lets a stale/partial tokens document through:
// `{ palette: { color: {}, spacing: {}, radius: {} }, theme: { semantic:
// {}, presets: {} }, components: {} }` is a "unified tokens document", so
// POST /api/tokens (studio server and Next route) and a studio save with
// `tokensJson` compiled it and overwrote tokens/tokens.json behind a
// success response — every palette color, theme preset, and registered
// component gone, after which every plan fails with unknown-component.
// Same wipe class as the empty-registry guards in saveProjectRegistry.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { POST } from '../app/api/tokens/route';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];
const servers: http.Server[] = [];
const originalCwd = process.cwd();

const EMPTY_DOC = {
  palette: { color: {}, spacing: {}, radius: {} },
  theme: { semantic: {}, presets: {} },
  components: {},
};

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-tokens-empty-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(originalCwd, 'tokens', 'tokens.json'),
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

async function postJson(base: string, route: string, body: unknown) {
  const res = await fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as { success?: boolean; error?: string } };
}

afterEach(async () => {
  process.chdir(originalCwd);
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

describe('empty tokens document sections', () => {
  it('studio POST /api/tokens refuses an emptied document without touching tokens.json', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const emptiedComponents = JSON.parse(before);
    emptiedComponents.components = {};

    for (const body of [EMPTY_DOC, emptiedComponents]) {
      const { status, json } = await postJson(base, '/api/tokens', body);
      expect(status).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/empty/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('studio save refuses an emptied tokensJson without touching tokens.json', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);

    const { status, json } = await postJson(base, '/api/studio/save', {
      registry,
      tokensJson: JSON.stringify(EMPTY_DOC),
    });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/empty/i);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('Next POST /api/tokens refuses an emptied document without touching tokens.json', async () => {
    const dir = createTempProject();
    process.chdir(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const req = new NextRequest('http://localhost:3000/api/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
      body: JSON.stringify({ tokens: EMPTY_DOC }),
    });
    const res = await POST(req);
    const json = (await res.json()) as { success?: boolean; error?: string };
    expect(res.status).toBe(400);
    expect(json.error).toMatch(/empty/i);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('still saves the real document through studio POST /api/tokens', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));

    const { status, json } = await postJson(base, '/api/tokens', doc);
    expect(status).toBe(200);
    expect(json.success).toBe(true);
  });
});
