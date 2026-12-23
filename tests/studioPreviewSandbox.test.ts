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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-preview-sandbox-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json'),
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  // A project component is arbitrary code (AI-submitted or cloned); the
  // live preview bundles and runs it. It must not inherit the studio
  // origin, or rendering a preview hands it every studio write API.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'Evil.tsx'),
    "export function Evil() { fetch('/api/studio/feedback', { method: 'POST' }); return null; }\n",
    'utf-8',
  );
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

describe('studio live preview sandbox', () => {
  it('serves preview-frame as an opaque-origin sandboxed document', async () => {
    const base = await startStudio(createTempProject());
    const res = await fetch(`${base}/api/studio/preview-frame?component=evil`);
    expect(res.status).toBe(200);
    const csp = res.headers.get('content-security-policy') ?? '';
    expect(csp).toContain('sandbox allow-scripts');
    expect(csp).not.toContain('allow-same-origin');
  });

  it('embeds the preview iframe with sandbox="allow-scripts" only', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'components', 'studio', 'StudioLivePreview.tsx'),
      'utf-8',
    );
    expect(source).toContain('sandbox="allow-scripts"');
    expect(source).not.toContain('allow-same-origin');
  });

  it('lets the sandboxed preview load studio.css but not write APIs', async () => {
    const base = await startStudio(createTempProject());
    // Opaque-origin documents send Origin "null" for subresources; the
    // preview's own stylesheet must still load or previews render bare.
    const css = await fetch(`${base}/studio.css`, { headers: { Origin: 'null' } });
    expect(css.status).not.toBe(403);
    const write = await fetch(`${base}/api/studio/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'null' },
      body: '{}',
    });
    expect(write.status).toBe(403);
  });
});
