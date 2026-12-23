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
import { OPTIONS, POST } from '../app/api/tokens/route';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { aiInstructionsStatus, renderAiInstructions } from '../lib/services/aiInstructions';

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

async function postTokens(body: unknown, extraHeaders: Record<string, string> = {}) {
  const req = new NextRequest('http://localhost:3000/api/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', host: 'localhost:3000', ...extraHeaders },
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

  it('syncs css/tokens.css, manifest and AI instructions on a token value change', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const { registry } = loadProjectRegistry(dir);
    const { manifest } = buildAtomManifest(dir, registry);
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), `# mine\n\n${renderAiInstructions(manifest)}\n`, 'utf-8');

    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.palette.color.blue['600'].$value = '#123456';
    const { status, json } = await postTokens({ tokens: doc });
    expect(status).toBe(200);
    expect(json.success).toBe(true);

    expect(fs.readFileSync(path.join(dir, 'css', 'tokens.css'), 'utf-8')).toContain('#123456');
    const writtenManifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(writtenManifest.contentHash).not.toBe(manifest.contentHash);
    const agents = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8');
    expect(agents).toContain('# mine');
    expect(agents).toContain(writtenManifest.contentHash);
    const statuses = aiInstructionsStatus(writtenManifest, (f) => {
      try { return fs.readFileSync(path.join(dir, f), 'utf-8'); } catch { return null; }
    });
    expect(statuses.find((s) => s.file === 'AGENTS.md')?.inSync).toBe(true);
  });

  // Origin "null" is the Figma plugin, but also any sandboxed iframe on
  // any website. The studio server allows it only for token *reads* and
  // plan validation; this route is a write (SSOT + CSS, incl. caller
  // customCss), so a sandboxed page must not reach it while the dev
  // server runs.
  it('refuses an Origin null write without touching the SSOT', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const doc = JSON.parse(before);
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const { status, json } = await postTokens(
      { tokens: doc, css: 'body { display: none }' },
      { origin: 'null' }
    );

    expect(status).toBe(403);
    expect(json.success).not.toBe(true);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    expect(fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8')).not.toContain(
      'display: none'
    );
  });

  it('refuses the Origin null preflight for the write', async () => {
    const req = new NextRequest('http://localhost:3000/api/tokens', {
      method: 'OPTIONS',
      headers: { host: 'localhost:3000', origin: 'null' },
    });
    const res = await OPTIONS(req);
    expect(res.status).toBe(403);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  // A rebinding hostname such as localhost.evil.example starts with
  // "localhost" but is not the local dev server.
  it('refuses a localhost-prefixed foreign host', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const doc = JSON.parse(before);
    doc.updatedAt = '2099-01-01T00:00:00.000Z';

    const { status } = await postTokens(
      { tokens: doc },
      { host: 'localhost.evil.example' }
    );

    expect(status).toBe(403);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });
});
