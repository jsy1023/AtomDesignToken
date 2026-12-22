// The Next dev route POST /api/tokens (app/api/tokens/route.ts) is the
// second token-save surface beside the local studio server. It wrote
// tokens/tokens.json before validating or compiling: an array or
// shape-wrong `tokens` payload wiped the SSOT behind a success response,
// and a blocked css/atom-ui.css destination was swallowed by the compile
// try/catch while the response still claimed a recompile. The studio
// endpoint already validates + compiles + shape-checks before writing;
// this route must do the same.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { POST } from '../app/api/tokens/route';

const tempDirs: string[] = [];
const originalCwd = process.cwd();

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-next-tokens-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.join(originalCwd, 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(
    path.join(dir, 'css', 'atom-ui.css'),
    ':root {}\n/* === Universal Component Classes === */\n.atom-btn {}\n',
    'utf-8'
  );
  process.chdir(dir);
  return dir;
}

async function postTokens(body: unknown) {
  const req = new NextRequest('http://localhost:3000/api/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
    body: JSON.stringify(body),
  });
  const res = await POST(req);
  return { status: res.status, json: (await res.json()) as { success?: boolean; error?: string } };
}

afterEach(() => {
  process.chdir(originalCwd);
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('POST /api/tokens (Next route) save shape', () => {
  it.each([
    ['an array', []],
    ['a shape-wrong object', { tokens: 'x' }],
  ])('refuses %s tokens payload without touching the SSOT', async (_label, tokens) => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const { status, json } = await postTokens({ tokens });

    expect(status).toBe(400);
    expect(json.success).not.toBe(true);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('refuses before writing when css/atom-ui.css is a directory', async () => {
    const dir = createTempProject();
    fs.rmSync(path.join(dir, 'css', 'atom-ui.css'));
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'));
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const doc = JSON.parse(before);
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const { status, json } = await postTokens({ tokens: doc });

    expect(status).toBe(400);
    expect(json.error).toContain('css/atom-ui.css');
    expect(json.error).not.toMatch(/EISDIR|ENOTDIR/);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('still saves a valid document and preserves universal classes', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const { status, json } = await postTokens({ tokens: doc });

    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(JSON.parse(fs.readFileSync(tokensPath, 'utf-8')).updatedAt).toBe(
      '2099-01-01T00:00:00.000Z'
    );
    expect(fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8')).toContain(
      '.atom-btn {}'
    );
  });
});
