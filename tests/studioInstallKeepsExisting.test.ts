// POST /api/studio/install-components overwrote an existing (possibly
// designer-customized) components/ui file with the packaged version and
// reported success, while CLI `add` keeps the user's file unless --force.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-install-keep-'));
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

describe('POST /api/studio/install-components keeps existing files', () => {
  it('does not overwrite a customized component file and reports it kept', async () => {
    const dir = createTempProject();
    const uiDir = path.join(dir, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    const custom = '// designer customization\nexport const Button = () => null;\n';
    fs.writeFileSync(path.join(uiDir, 'Button.tsx'), custom, 'utf-8');

    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/install-components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: ['button', 'badge'] }),
    });
    const json = (await res.json()) as {
      success?: boolean;
      installed?: string[];
      keptExisting?: string[];
    };
    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(fs.readFileSync(path.join(uiDir, 'Button.tsx'), 'utf-8')).toBe(custom);
    expect(json.keptExisting).toContain('button');
    expect(json.installed).not.toContain('button');
    expect(json.installed).toContain('badge');
    expect(fs.existsSync(path.join(uiDir, 'Badge.tsx'))).toBe(true);
  });
});
