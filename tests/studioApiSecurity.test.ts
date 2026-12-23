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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-api-sec-'));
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

describe('studio API security audit', () => {
  it('blocks Origin null on every file-writing endpoint, allows reads + plan validate', async () => {
    const base = await startStudio(createTempProject());
    const writes = [
      '/api/studio/save',
      '/api/studio/sync',
      '/api/studio/analyze',
      '/api/studio/tokenize',
      '/api/studio/components',
      '/api/studio/import',
      '/api/tokens',
      '/api/studio/gateway/mcp',
      '/api/studio/gateway/refresh-manifest',
      '/api/studio/gateway/theme',
    ];
    for (const pathname of writes) {
      const res = await fetch(`${base}${pathname}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'null' },
        body: '{}',
      });
      expect(res.status, pathname).toBe(403);
    }
    const read = await fetch(`${base}/api/studio/manifest`, { headers: { Origin: 'null' } });
    expect(read.status).toBe(200);
    const validate = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'null' },
      body: JSON.stringify({ requestText: '{"component":"button"}' }),
    });
    expect(validate.status).not.toBe(403);
  });

  it('rejects non-loopback Host headers (DNS rebinding) and sends nosniff', async () => {
    const base = await startStudio(createTempProject());
    const port = Number(new URL(base).port);
    const status = await new Promise<number>((resolve, reject) => {
      const req = http.request(
        { host: '127.0.0.1', port, path: '/api/studio/manifest', headers: { Host: 'evil.example' } },
        (res) => { res.resume(); resolve(res.statusCode || 0); }
      );
      req.on('error', reject);
      req.end();
    });
    expect(status).toBe(403);

    const ok = await fetch(`${base}/api/studio/manifest`);
    expect(ok.status).toBe(200);
    expect(ok.headers.get('x-content-type-options')).toBe('nosniff');
    expect(ok.headers.get('cache-control')).toBe('no-store');
  });

  it('blocks external origins on the gateway one-click writes', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    for (const pathname of ['/api/studio/gateway/mcp', '/api/studio/gateway/refresh-manifest']) {
      const res = await fetch(`${base}${pathname}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
        body: '{}',
      });
      expect(res.status, pathname).toBe(403);
    }
    // Nothing was written by the blocked calls.
    expect(fs.existsSync(path.join(dir, '.mcp.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('limits Origin null reads to the endpoints the Figma plugin pulls', async () => {
    // Origin "null" is also any sandboxed iframe on any website: while the
    // studio runs, such a page could read the bundled component source
    // (preview-frame), the judgment log, and gateway status if every GET
    // were allowed. The plugin only pulls manifest/registry/tokens.
    const base = await startStudio(createTempProject());
    for (const pathname of [
      '/api/studio/preview-frame?component=button',
      '/api/studio/component-preview-meta?component=button',
      '/api/studio/component-previews',
      '/api/studio/feedback',
      '/api/studio/gateway',
      '/api/studio/gateway/figma-variables',
      '/api/studio/templates',
      '/api/studio/instructions',
      '/api/studio/tokens',
      '/api/studio/component-tokens',
      '/api/studio/events',
    ]) {
      const res = await fetch(`${base}${pathname}`, { headers: { Origin: 'null' } });
      expect(res.status, pathname).toBe(403);
      await res.text().catch(() => undefined);
    }
    for (const pathname of ['/api/studio/manifest', '/api/studio/registry', '/api/tokens']) {
      const res = await fetch(`${base}${pathname}`, { headers: { Origin: 'null' } });
      expect(res.status, pathname).toBe(200);
      await res.text().catch(() => undefined);
    }
    // The studio UI itself (localhost origin) keeps every read.
    const ui = await fetch(`${base}/api/studio/feedback`, { headers: { Origin: base } });
    expect(ui.status).toBe(200);
  });

  it('still allows localhost-origin writes', async () => {
    const base = await startStudio(createTempProject());
    const res = await fetch(`${base}/api/studio/sync`, {
      method: 'POST',
      headers: { Origin: base },
    });
    expect(res.status).toBe(200);
  });
});
