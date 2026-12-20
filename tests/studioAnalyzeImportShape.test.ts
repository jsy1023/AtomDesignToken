// POST /api/studio/analyze|import|tokenize silently coerced shape-wrong
// fields: analyze with non-array `files` scanned the whole project instead
// of the pasted files, import with non-array `specs` reported success while
// importing nothing, and non-string brandColor/customReplacements values
// crashed with a generic TypeError message.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-analyze-shape-'));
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

async function post(base: string, route: string, body: unknown) {
  const res = await fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return {
    status: res.status,
    json: (await res.json()) as {
      success?: boolean;
      error?: string;
      errors?: string[];
      report?: unknown;
    },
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

describe('studio analyze/import/tokenize shape validation', () => {
  it('rejects shape-wrong analyze fields instead of scanning the project', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    for (const body of [
      { files: 'Button.tsx' },
      { files: [{ name: 42, content: 'x' }] },
      { files: [{ name: 'A.tsx', content: 42 }] },
      { files: [null] },
      { targetPath: 42 },
    ]) {
      const { status, json } = await post(base, '/api/studio/analyze', body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/files|targetPath/);
    }
  });

  it('still analyzes pasted files', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { status, json } = await post(base, '/api/studio/analyze', {
      files: [{ name: 'A.tsx', content: 'export const A = () => <div className="bg-[#123456]" />;' }],
    });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.report).toBeTruthy();
  });

  it('rejects shape-wrong import fields without writing anything', async () => {
    const dir = createTempProject();
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    const base = await startStudio(dir);
    for (const body of [
      { specs: 'button' },
      { specs: [null] },
      { brandColor: 123456 },
      { themeName: 42 },
      { targetFiles: 'src/A.tsx', applyToSourceFiles: true },
      { targetFiles: [42], applyToSourceFiles: true },
      { sourceSnippets: [{ name: 'A.tsx', content: 42 }] },
      { customReplacements: { '#123456': 42 }, sourceSnippets: [{ name: 'A.tsx', content: 'x' }] },
      { customReplacements: ['#123456'] },
      { registerToStudio: 'yes' },
    ]) {
      const { status, json } = await post(base, '/api/studio/import', body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error ?? (json.errors ?? []).join(' ')).toMatch(
        /specs|brandColor|themeName|targetFiles|sourceSnippets|customReplacements|registerToStudio/
      );
    }
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
  });

  it('rejects shape-wrong tokenize customReplacements', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    for (const body of [
      { content: 'x', customReplacements: { '#123456': 42 } },
      { content: 'x', customReplacements: ['#123456'] },
    ]) {
      const { status, json } = await post(base, '/api/studio/tokenize', body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/customReplacements/);
    }
    const ok = await post(base, '/api/studio/tokenize', { content: 'bg-[#123456]' });
    expect(ok.status).toBe(200);
    expect(ok.json.success).toBe(true);
  });
});
