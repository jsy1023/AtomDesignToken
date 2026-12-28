// A stale support module (e.g. an old labels.ts without atomLabels)
// was kept silently while `add button` installed a Button that imports
// from it and reported success — the project then failed to build with
// no hint which file was out of date. Kept-but-different support
// modules must be named, in the CLI output and the studio response.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { execCli } from './helpers/runCli';
import { startLocalTokenStudio } from '../src/studioServer';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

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

function tempProject(withStaleLabels: boolean): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-support-'));
  tempDirs.push(dir);
  if (withStaleLabels) {
    const uiDir = path.join(dir, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    fs.writeFileSync(path.join(uiDir, 'labels.ts'), 'export const stale = true;\n', 'utf-8');
  }
  return dir;
}

describe('kept support modules are reported, not silent', () => {
  it('CLI add names a kept-but-different labels.ts', () => {
    const dir = tempProject(true);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const out = execCli([cli, 'add', 'button'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
    expect(fs.readFileSync(path.join(dir, 'components', 'ui', 'labels.ts'), 'utf-8'))
      .toBe('export const stale = true;\n');
    expect(out).toContain('labels.ts');
    expect(out).toMatch(/support module.*kept|kept.*support module/i);
    expect(out).toContain('--force');
  });

  it('CLI add stays quiet when the support module already matches', () => {
    const dir = tempProject(false);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    execCli([cli, 'add', 'button'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
    const out = execCli([cli, 'add', 'badge'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
    expect(out).not.toMatch(/support module/i);
  });

  it('studio install reports keptSupportFiles', async () => {
    const dir = tempProject(true);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');

    const server = startLocalTokenStudio({ port: 0, cwd: dir });
    servers.push(server);
    await new Promise<void>((resolve) => {
      if (server.listening) resolve();
      else server.once('listening', () => resolve());
    });
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const res = await fetch(`${base}/api/studio/install-components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: ['button'] }),
    });
    const json = (await res.json()) as { success?: boolean; keptSupportFiles?: string[] };
    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.keptSupportFiles).toContain('components/ui/labels.ts');
    expect(fs.readFileSync(path.join(dir, 'components', 'ui', 'labels.ts'), 'utf-8'))
      .toBe('export const stale = true;\n');
  });
});
