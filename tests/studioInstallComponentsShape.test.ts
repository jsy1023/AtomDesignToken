// POST /api/studio/install-components silently dropped unknown ids (and
// treated a non-array `ids` as empty), then rewrote registry/manifest and
// reported success — a typo'd selection looked installed.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-install-shape-'));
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

async function postInstall(base: string, body: unknown) {
  const res = await fetch(`${base}/api/studio/install-components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return {
    status: res.status,
    json: (await res.json()) as { success?: boolean; error?: string; installed?: string[] },
  };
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

describe('POST /api/studio/install-components shape validation', () => {
  it('rejects unknown ids without installing anything', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button', 'buton'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/buton/);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('rejects missing, empty, or non-string ids', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    for (const body of [{}, { ids: [] }, { ids: 'button' }, { ids: [42] }, { ids: [''] }]) {
      const { status, json } = await postInstall(base, body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/ids/i);
    }
    expect(fs.existsSync(path.join(dir, 'components', 'ui'))).toBe(false);
  });

  it('still installs known ids', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button'] });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.installed).toContain('button');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
  });
});
