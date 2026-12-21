// POST /api/studio/install-components wrote component files first and only
// then hit blocked destinations (a directory at components/ui/Button.tsx,
// index.ts, a support module, or atom.manifest.json), dying with a raw
// EISDIR/ENOTDIR after a partial install had already landed. Every other
// writer pre-checks destination shapes; this endpoint must too.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-install-dest-'));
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

describe('POST /api/studio/install-components destination shapes', () => {
  it('rejects a directory at the component destination before writing anything', async () => {
    const dir = createTempProject();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'Button.tsx'), { recursive: true });
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/Button\.tsx/);
    expect(json.error).not.toMatch(/EISDIR|ENOTDIR/);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'index.ts'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('rejects components/ui being a regular file', async () => {
    const dir = createTempProject();
    fs.mkdirSync(path.join(dir, 'components'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'components', 'ui'), 'not a directory\n', 'utf-8');
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/components[/\\]ui/);
    expect(json.error).not.toMatch(/EISDIR|ENOTDIR|EEXIST/);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('rejects a blocked manifest destination without installing components first', async () => {
    const dir = createTempProject();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'), { recursive: true });
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/atom\.manifest\.json/);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('rejects a directory at the barrel index.ts without installing components first', async () => {
    const dir = createTempProject();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'index.ts'), { recursive: true });
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['button'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/index\.ts/);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('rejects a directory at a support-module destination without a partial install', async () => {
    const dir = createTempProject();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'overlay.ts'), { recursive: true });
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['modal'] });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/overlay\.ts/);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Modal.tsx'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('still installs when destinations are well-shaped', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { status, json } = await postInstall(base, { ids: ['modal'] });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Modal.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'overlay.ts'))).toBe(true);
  });
});
