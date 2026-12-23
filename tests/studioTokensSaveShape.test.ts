// POST /api/tokens wrote the request body straight into tokens/tokens.json
// before compiling it: a shape-wrong body (`[]`, `{"tokens":"x"}`) wiped
// the SSOT and still reported success with an empty :root, and a body that
// failed compilation left the broken document on disk behind a 400.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { aiInstructionsStatus, renderAiInstructions } from '../lib/services/aiInstructions';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-tokens-save-'));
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

describe('POST /api/tokens shape validation', () => {
  it('rejects shape-wrong bodies without touching tokens.json', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    for (const body of [[], { tokens: 'x' }, 'nope', 42, null]) {
      const { status, json } = await postTokens(base, body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/tokens/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('leaves tokens.json unchanged when compilation fails', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const doc = JSON.parse(before);
    const preset = Object.values(doc.theme.presets)[0] as {
      tokens: Record<string, { $value: unknown }>;
    };
    preset.tokens.primary.$value = 123;

    const { status, json } = await postTokens(base, doc);
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('still saves a valid unified tokens document', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));

    const { status, json } = await postTokens(base, doc);
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(JSON.parse(fs.readFileSync(tokensPath, 'utf-8'))).toEqual(doc);
  });

  it('refreshes generated AI instructions when a token value changes', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const { registry } = loadProjectRegistry(dir);
    const { manifest } = buildAtomManifest(dir, registry);
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), `# mine\n\n${renderAiInstructions(manifest)}\n`, 'utf-8');
    const base = await startStudio(dir);

    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.palette.color.blue['600'].$value = '#123456';
    const { status, json } = await postTokens(base, doc);
    expect(status).toBe(200);
    expect(json.success).toBe(true);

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
});
