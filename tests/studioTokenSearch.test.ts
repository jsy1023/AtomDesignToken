import fs from 'fs';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { flattenStudioTokens, parseTokenSearchQuery, searchStudioTokens } from '../lib/services/studioTokenSearch';
import type { AtomManifest } from '../lib/services/atomManifest';
import { startLocalTokenStudio } from '../src/studioServer';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('studio token search core', () => {
  it('flattens SSOT tiers with ids, values and usage', () => {
    const entries = flattenStudioTokens(ssot, manifest);
    expect(entries.length).toBeGreaterThan(100);
    const primary = entries.find((e) => e.id === '--atom-color-primary');
    expect(primary).toBeTruthy();
    expect(primary?.tier).toBe('theme');
    expect(primary?.used).toBe(true);
    expect(primary?.usedByComponents.length).toBeGreaterThan(0);
  });

  it('filters by query terms, tier, type, family and used with facets + paging', () => {
    const byQuery = searchStudioTokens(ssot, manifest, { q: 'primary', limit: 5 });
    expect(byQuery.total).toBeGreaterThan(0);
    expect(byQuery.tokens.length).toBeLessThanOrEqual(5);
    expect(byQuery.tokens.every((t) => JSON.stringify(t).toLowerCase().includes('primary'))).toBe(true);

    const paletteBlue = searchStudioTokens(ssot, manifest, { tier: 'palette', family: 'blue', limit: 500 });
    expect(paletteBlue.total).toBeGreaterThan(0);
    expect(paletteBlue.tokens.every((t) => t.tier === 'palette' && t.family === 'blue')).toBe(true);
    expect(paletteBlue.facets.tiers.palette).toBe(paletteBlue.total);

    const unused = searchStudioTokens(ssot, manifest, { used: false, limit: 500 });
    expect(unused.tokens.every((t) => !t.used)).toBe(true);

    const page = searchStudioTokens(ssot, manifest, { limit: 3, offset: 3 });
    const first = searchStudioTokens(ssot, manifest, { limit: 3 });
    expect(page.tokens[0].path).not.toBe(first.tokens[0].path);
  });

  it('parses query params defensively', () => {
    const q = parseTokenSearchQuery(new URLSearchParams('q=space&tier=theme&used=true&limit=abc&offset=-2'));
    expect(q.q).toBe('space');
    expect(q.tier).toBe('theme');
    expect(q.used).toBe(true);
    expect(q.limit).toBeUndefined();
    expect(searchStudioTokens(ssot, manifest, q).limit).toBe(50);
  });
});

describe('GET /api/studio/tokens', () => {
  const servers: ReturnType<typeof startLocalTokenStudio>[] = [];
  afterEach(async () => {
    while (servers.length) {
      const server = servers.pop();
      if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('serves filtered token search', async () => {
    const studio = startLocalTokenStudio({ port: 0, cwd: REPO });
    servers.push(studio);
    await new Promise<void>((resolve) => (studio.listening ? resolve() : studio.once('listening', () => resolve())));
    const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;

    const res = await fetch(`${base}/api/studio/tokens?q=primary&tier=theme&limit=5`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.total).toBeGreaterThan(0);
    expect(data.tokens.every((t: { tier: string }) => t.tier === 'theme')).toBe(true);
    expect(data.manifestContentHash).toMatch(/^[a-f0-9]{64}$/);

    const home = await (await fetch(`${base}/`)).text();
    expect(home).toContain('token-search-q');
    expect(home).toContain('/api/studio/tokens');
  });
});
