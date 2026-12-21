// POST /api/tokens wrote tokens/tokens.json first and only then hit a
// blocked destination (a directory at css/atom-ui.css, css/tokens.css, or
// atom.manifest.json), dying with a raw EISDIR after the SSOT had already
// changed — a partial save behind a 400. Every other writer pre-checks
// destination shapes; this endpoint must too.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-tokens-dest-'));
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

async function postTokens(base: string, body: unknown) {
  const res = await fetch(`${base}/api/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as { success?: boolean; error?: string } };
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

describe('POST /api/tokens destination shapes', () => {
  it.each([
    ['css/atom-ui.css'],
    ['css/tokens.css'],
    ['atom.manifest.json'],
  ])('refuses before writing when %s is a directory', async (blockedRel) => {
    const dir = createTempProject();
    const blockedAbs = path.join(dir, blockedRel);
    fs.rmSync(blockedAbs, { force: true });
    fs.mkdirSync(blockedAbs, { recursive: true });

    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const doc = JSON.parse(before);
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const base = await startStudio(dir);
    const { status, json } = await postTokens(base, doc);

    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toContain(blockedRel);
    expect(json.error).not.toMatch(/EISDIR|ENOTDIR/);
    // Nothing landed: SSOT untouched, no manifest invented.
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    if (blockedRel !== 'atom.manifest.json') {
      expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    }
  });

  it('still saves when every destination is a regular file', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const base = await startStudio(dir);
    const { status, json } = await postTokens(base, doc);

    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(JSON.parse(fs.readFileSync(tokensPath, 'utf-8')).updatedAt).toBe(
      '2099-01-01T00:00:00.000Z'
    );
  });
});
