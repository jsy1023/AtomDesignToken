import type { AddressInfo } from 'net';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

const REPO = path.resolve(__dirname, '..');
const servers: ReturnType<typeof startLocalTokenStudio>[] = [];
const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-gateway-actions-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO, 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

async function startStudio(cwd: string): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd });
  servers.push(studio);
  await new Promise<void>((resolve) => {
    if (studio.listening) resolve();
    else studio.once('listening', () => resolve());
  });
  const addr = studio.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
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

describe('studio Gateway Hub one-click actions (Sprint 2)', () => {
  it('creates .mcp.json, then merges preserving other servers', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);

    const created = await fetch(`${base}/api/studio/gateway/mcp`, { method: 'POST' });
    expect(created.status).toBe(200);
    const createdData = await created.json();
    expect(createdData.created).toBe(true);
    expect(createdData.gateway.mcp.hasAtomsystemServer).toBe(true);
    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(onDisk.mcpServers.atomsystem.command).toBe('npx');

    onDisk.mcpServers.other = { command: 'other-server' };
    fs.writeFileSync(path.join(dir, '.mcp.json'), JSON.stringify(onDisk), 'utf-8');
    const merged = await fetch(`${base}/api/studio/gateway/mcp`, { method: 'POST' });
    expect(merged.status).toBe(200);
    expect((await merged.json()).created).toBe(false);
    const after = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(after.mcpServers.other.command).toBe('other-server');
    expect(after.mcpServers.atomsystem.command).toBe('npx');
  });

  it('refuses to overwrite a malformed .mcp.json', async () => {
    const dir = createTempProject();
    fs.writeFileSync(path.join(dir, '.mcp.json'), '{broken json', 'utf-8');
    const base = await startStudio(dir);

    const status = await (await fetch(`${base}/api/studio/gateway`)).json();
    expect(status.gateway.mcp.configMalformed).toBe(true);

    const res = await fetch(`${base}/api/studio/gateway/mcp`, { method: 'POST' });
    expect(res.status).toBe(400);
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe('{broken json');
  });

  it('refresh-manifest regenerates the manifest and AI instructions, clearing drift', async () => {
    const dir = createTempProject();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# hand-written rules\n', 'utf-8');
    const base = await startStudio(dir);

    const before = await (await fetch(`${base}/api/studio/gateway`)).json();
    expect(before.gateway.ssot.manifestExists).toBe(false);
    expect(before.gateway.figma.componentSets.every((s: { drift: boolean }) => s.drift)).toBe(true);
    expect(before.gateway.studio.port).toBeGreaterThan(0);
    expect(before.gateway.studio.lastSsotSavedAt).toBeTruthy();
    expect(before.gateway.figma.lastFigmaPingAt).toBeNull();

    const res = await fetch(`${base}/api/studio/gateway/refresh-manifest`, { method: 'POST' });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.contentHash).toBeTruthy();
    expect(data.gateway.ssot.manifestExists).toBe(true);
    expect(data.gateway.ssot.driftOk).toBe(true);
    expect(data.gateway.figma.componentSets.every((s: { drift: boolean }) => !s.drift)).toBe(true);
    const agents = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8');
    expect(agents).toContain('# hand-written rules');
    expect(agents).toContain(data.contentHash);
  });

  it('downloads DTCG / Figma Variables JSON as an attachment', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/gateway/figma-variables`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toContain('atom-figma-variables.json');
    const data = await res.json();
    expect(Array.isArray(data.exported)).toBe(true);
    expect(data.exported.length).toBeGreaterThan(0);
  });

  it('records lastFigmaPingAt only for plugin (Origin: null) manifest fetches', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);

    await fetch(`${base}/api/studio/manifest`);
    let status = await (await fetch(`${base}/api/studio/gateway`)).json();
    expect(status.gateway.figma.lastFigmaPingAt).toBeNull();

    const plugin = await fetch(`${base}/api/studio/manifest`, {
      headers: { Origin: 'null' },
    });
    expect(plugin.status).toBe(200);
    status = await (await fetch(`${base}/api/studio/gateway`)).json();
    expect(status.gateway.figma.lastFigmaPingAt).toBeTruthy();
    expect(Date.parse(status.gateway.figma.lastFigmaPingAt)).toBeLessThanOrEqual(Date.now());
  });
});
