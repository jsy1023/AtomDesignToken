import fs from 'fs';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { flattenStudioTokens, parseTokenSearchQuery, searchStudioTokens } from '../lib/services/studioTokenSearch';
import type { AtomManifest } from '../lib/services/atomManifest';
import { startLocalTokenStudio } from '../src/studioServer';
import { getStudioHtml } from '../src/studio/studioHtml';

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

  it('ranks the semantic token itself first, not component binding paths', () => {
    // The studio UI searches with limit=30. Alphabetical order buried
    // --atom-color-primary behind hundreds of components-tier binding
    // entries (id null, value "{theme.semantic.primary}"), so searching
    // "primary" in the token studio never showed the primary token.
    const primary = searchStudioTokens(ssot, manifest, { q: 'primary', limit: 30 });
    expect(primary.tokens[0].id).toBe('--atom-color-primary');
    expect(primary.tokens.some((t) => t.id === '--atom-text-primary')).toBe(true);

    const exact = searchStudioTokens(ssot, manifest, { q: '--atom-color-primary', limit: 30 });
    expect(exact.tokens[0].id).toBe('--atom-color-primary');

    // Paging stays deterministic across the ranked order.
    const page1 = searchStudioTokens(ssot, manifest, { q: 'primary', limit: 10 });
    const page2 = searchStudioTokens(ssot, manifest, { q: 'primary', limit: 10, offset: 10 });
    const overlap = page1.tokens.filter((t) => page2.tokens.some((u) => u.path === t.path));
    expect(overlap).toEqual([]);
  });

  it('rejects malformed query params instead of silently dropping them', () => {
    // Each of these used to return an unfiltered/default 200 result:
    // the caller's filter never applied and nothing said so.
    for (const bad of [
      'limit=abc',
      'limit=1.9',
      'offset=-2',
      'offset=1.5',
      'used=maybe',
      'bogus=1',
      'limit=5&limit=6',
    ]) {
      expect(() => parseTokenSearchQuery(new URLSearchParams(bad)), bad).toThrow();
    }
    const q = parseTokenSearchQuery(new URLSearchParams('q=space&tier=theme&used=true&limit=5'));
    expect(q).toMatchObject({ q: 'space', tier: 'theme', used: true, limit: 5 });
  });

  it('resolves filter values case-insensitively and rejects unknown ones', () => {
    const byTier = searchStudioTokens(ssot, manifest, { tier: 'Theme', limit: 5 });
    expect(byTier.total).toBeGreaterThan(0);
    expect(byTier.tokens.every((t) => t.tier === 'theme')).toBe(true);
    const byFamily = searchStudioTokens(ssot, manifest, { family: 'Blue', limit: 5 });
    expect(byFamily.total).toBeGreaterThan(0);
    // A typo'd filter is an error, not an empty success.
    expect(() => searchStudioTokens(ssot, manifest, { tier: 'them' })).toThrow(/Unknown tier/);
    expect(() => searchStudioTokens(ssot, manifest, { family: 'blu' })).toThrow(/Unknown family/);
    expect(() => searchStudioTokens(ssot, manifest, { type: 'colour' })).toThrow(/Unknown type/);
    expect(() => searchStudioTokens(ssot, manifest, { tier: '' })).toThrow(/non-empty/);
    expect(() => searchStudioTokens(ssot, manifest, { limit: 0 })).toThrow(/"limit"/);
    expect(() => searchStudioTokens(ssot, manifest, { limit: 501 })).toThrow(/"limit"/);
    expect(() => searchStudioTokens(ssot, manifest, { offset: -1 })).toThrow(/"offset"/);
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

    // Malformed filters are 400, never an unfiltered 200.
    for (const bad of ['tier=them', 'used=maybe', 'limit=abc', 'bogus=1']) {
      const badRes = await fetch(`${base}/api/studio/tokens?${bad}`);
      expect(badRes.status, bad).toBe(400);
      expect((await badRes.json()).success).toBe(false);
    }
    const caseRes = await fetch(`${base}/api/studio/tokens?tier=Theme&limit=5`);
    expect(caseRes.status).toBe(200);
    expect((await caseRes.json()).total).toBeGreaterThan(0);

    // Content assertions target the fallback shell directly: when
    // dist/studio exists (after build:lib) `/` serves the SPA shell
    // instead, and the suite must not depend on build artifacts.
    const homeRes = await fetch(`${base}/`);
    expect(homeRes.status).toBe(200);
    const home = getStudioHtml();
    expect(home).toContain('token-search-q');
    expect(home).toContain('/api/studio/tokens');
  });
});
