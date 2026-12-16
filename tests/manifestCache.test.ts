import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  clearManifestCaches,
  manifestCacheStats,
} from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

describe('manifest generation cache', () => {
  it('reuses file hashes and SSOT parse on rebuild, invalidates on edit', () => {
    const cwd = process.cwd();
    const { registry } = loadProjectRegistry(cwd);
    clearManifestCaches();
    const first = buildAtomManifest(cwd, registry).manifest;
    const missesAfterFirst = manifestCacheStats.hashMisses;
    expect(missesAfterFirst).toBeGreaterThan(0);

    const second = buildAtomManifest(cwd, registry).manifest;
    expect(second.contentHash).toBe(first.contentHash);
    expect(manifestCacheStats.hashHits).toBeGreaterThan(0);
    expect(manifestCacheStats.docHits).toBeGreaterThan(0);
    expect(manifestCacheStats.hashMisses).toBe(missesAfterFirst);
  });

  it('reflects a token value edit in a temp project (no stale cache)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cache-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const doc = (value: string) => ({
      palette: { color: { blue: { '500': { $value: value, variable: '--atom-palette-blue-500' } } } },
    });
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc('#111111')));
    const { registry } = loadProjectRegistry(dir);
    clearManifestCaches();
    const before = buildAtomManifest(dir, registry).manifest;
    expect(before.tokens.ids).toContain('--atom-palette-blue-500');

    // Same size, different content: bump mtime explicitly.
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    fs.writeFileSync(tokensPath, JSON.stringify(doc('#222222')));
    const later = new Date(Date.now() + 5000);
    fs.utimesSync(tokensPath, later, later);
    const after = buildAtomManifest(dir, registry).manifest;
    expect(after.hashes['tokens/tokens.json']).not.toBe(before.hashes['tokens/tokens.json']);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
