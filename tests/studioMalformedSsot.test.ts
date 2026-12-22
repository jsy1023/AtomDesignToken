// Studio HTTP surface presented the baseline registry as the project's
// truth when tokens/tokens.json was malformed: manifest/templates/
// registry/previews reads and plan validation returned 200 success with
// defaults (custom components/tokens silently gone), gateway status never
// named the broken file, and install-components wrote component files
// before saveProjectRegistry refused — a partial install behind a 400.
// CLI/MCP already refuse; studio must too, while gateway (status-like)
// reports the malformed file so the user can fix it.
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

const servers: ReturnType<typeof startLocalTokenStudio>[] = [];
const dirs: string[] = [];

function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-malformed-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '{"custom": "my-theme",,,BROKEN');
  return dir;
}

async function startStudio(cwd: string): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd });
  servers.push(studio);
  await new Promise<void>((resolve) => {
    if (studio.listening) resolve();
    else studio.once('listening', () => resolve());
  });
  const addr = studio.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop();
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  while (dirs.length > 0) {
    const dir = dirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('studio refuses a malformed SSOT instead of serving defaults', () => {
  it('registry-derived GET routes refuse naming tokens/tokens.json', async () => {
    const base = await startStudio(brokenProject());
    for (const route of [
      '/api/studio/manifest',
      '/api/studio/instructions',
      '/api/studio/templates',
      '/api/studio/tokens',
      '/api/studio/component-tokens',
      '/api/studio/registry',
      '/api/studio/component-previews',
      '/api/tokens',
    ]) {
      const res = await fetch(`${base}${route}`);
      const data = await res.json();
      expect(res.status, route).toBe(409);
      expect(data.success, route).toBe(false);
      expect(data.malformedSsotFiles, route).toEqual(['tokens/tokens.json']);
      expect(data.error, route).toMatch(/tokens\/tokens\.json/);
    }
  });

  it('plan validation refuses instead of validating against defaults', async () => {
    const base = await startStudio(brokenProject());
    const res = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: { component: 'button' } }),
    });
    const data = await res.json();
    expect(res.status).toBe(409);
    expect(data.success).toBe(false);
    expect(data.malformedSsotFiles).toEqual(['tokens/tokens.json']);
  });

  it('gateway status reports the malformed file', async () => {
    const base = await startStudio(brokenProject());
    const res = await fetch(`${base}/api/studio/gateway`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.gateway.ssot.malformedSsotFiles).toEqual(['tokens/tokens.json']);
  });

  it('install-components writes nothing when the SSOT is malformed', async () => {
    const dir = brokenProject();
    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/install-components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: base },
      body: JSON.stringify({ ids: ['button'] }),
    });
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toMatch(/tokens\/tokens\.json/);
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toContain('BROKEN');
  });

  it('import writes nothing when the SSOT is malformed', async () => {
    const dir = brokenProject();
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    const source = '<div className="bg-blue-600 text-white">Hello</div>\n';
    fs.writeFileSync(path.join(dir, 'src', 'Banner.tsx'), source);
    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: base },
      body: JSON.stringify({
        brandColor: '#2563eb',
        specs: [],
        applyToSourceFiles: true,
        targetFiles: ['src/Banner.tsx'],
      }),
    });
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(JSON.stringify(data)).toMatch(/tokens\/tokens\.json/);
    // The source rewrite used to land before saveProjectRegistry refused
    // the brand theme — a partial import behind a failure response.
    expect(fs.readFileSync(path.join(dir, 'src', 'Banner.tsx'), 'utf-8')).toBe(source);
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toContain('BROKEN');
  });
});
