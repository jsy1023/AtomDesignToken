// CLI `add` treats an existing components/ui/button.tsx (shadcn-style
// lowercase) as the user's Button file and keeps it, because creating
// Button.tsx beside it makes a case-duplicate pair git cannot check out
// on macOS/Windows. The studio install endpoint must do the same instead
// of silently creating the duplicate behind a success response.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-install-case-'));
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

describe('POST /api/studio/install-components case-variant files', () => {
  it('keeps an existing lowercase button.tsx instead of creating Button.tsx beside it', async () => {
    const dir = createTempProject();
    const uiDir = path.join(dir, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    const mine = 'export const Button = () => null; // my own button\n';
    fs.writeFileSync(path.join(uiDir, 'button.tsx'), mine, 'utf-8');
    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/install-components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: ['button'] }),
    });
    const json = (await res.json()) as {
      success?: boolean;
      installed?: string[];
      keptExisting?: string[];
    };
    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.keptExisting).toContain('button');
    expect(json.installed).not.toContain('button');
    expect(fs.readdirSync(uiDir).filter((f) => f.toLowerCase() === 'button.tsx')).toEqual([
      'button.tsx',
    ]);
    expect(fs.readFileSync(path.join(uiDir, 'button.tsx'), 'utf-8')).toBe(mine);
    // The barrel must point at the file that actually exists.
    const barrel = fs.readFileSync(path.join(uiDir, 'index.ts'), 'utf-8');
    expect(barrel).toContain("from './button'");
    expect(barrel).not.toContain("from './Button'");
  });
});
