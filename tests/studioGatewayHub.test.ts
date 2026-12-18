import type { AddressInfo } from 'net';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { applyGatewayTheme, buildStudioGatewayStatus } from '../src/studioGateway';

const REPO = path.resolve(__dirname, '..');
const servers: ReturnType<typeof startLocalTokenStudio>[] = [];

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
    const server = servers.pop();
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

describe('studio Gateway Hub', () => {
  it('joins SSOT, Figma registry, MCP config, themes, and doctor in one status', () => {
    const status = buildStudioGatewayStatus(REPO);
    expect(status.ssot.tokensExists).toBe(true);
    expect(status.ssot.cssExists).toBe(true);
    expect(status.ssot.componentCount).toBeGreaterThanOrEqual(43);
    expect(status.ssot.tokenCount).toBeGreaterThan(0);
    expect(status.figma.componentSetCount).toBe(status.ssot.componentCount);
    expect(status.figma.componentSets[0].componentSetName).toBeTruthy();
    expect(status.mcp.command).toBe('npx atomsystem mcp');
    expect(JSON.parse(status.mcp.configText).mcpServers.atomsystem.command).toBe('npx');
    expect(status.themes.total).toBeGreaterThanOrEqual(82);
    expect(status.themes.presets.some((p) => p.id === status.themes.activeThemeId)).toBe(true);
    expect(status.doctor.checks).toHaveLength(6);
    expect(status.doctor.pass + status.doctor.warn + status.doctor.fail).toBe(6);
  });

  it('reports a bare project honestly instead of pretending to be connected', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-gateway-'));
    const status = buildStudioGatewayStatus(dir);
    expect(status.ssot.tokensExists).toBe(false);
    expect(status.ssot.manifestExists).toBe(false);
    expect(status.ssot.driftOk).toBe(false);
    expect(status.mcp.configExists).toBe(false);
    expect(status.mcp.hasAtomsystemServer).toBe(false);
    expect(status.themes.total).toBe(0);
    expect(status.themes.activeThemeId).toBeNull();
    // Read-only: building the status must not create the files it reports on.
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, '.mcp.json'))).toBe(false);
  });

  it('applies a theme locally and leaves no manifest drift behind', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-gateway-theme-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));

    const before = buildStudioGatewayStatus(dir);
    const target = before.themes.presets.find((p) => p.id !== before.themes.activeThemeId);
    expect(target).toBeTruthy();

    const result = applyGatewayTheme(dir, target!.id);
    expect(result.themeId).toBe(target!.id);
    expect(result.status.themes.activeThemeId).toBe(target!.id);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(true);
    expect(result.status.ssot.driftOk).toBe(true);

    expect(() => applyGatewayTheme(dir, 'no-such-theme')).toThrow(/not found/);
  });

  it('serves the hub over the local studio API and rejects a missing themeId', async () => {
    const base = await startStudio(REPO);
    const res = await fetch(`${base}/api/studio/gateway`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.gateway.themes.total).toBeGreaterThanOrEqual(82);
    expect(data.gateway.mcp.configText).toContain('atomsystem');

    const bad = await fetch(`${base}/api/studio/gateway/theme`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(bad.status).toBe(400);
  });
});
