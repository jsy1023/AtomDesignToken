import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ATOM_VERSION } from '../lib/version';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));
const tokens = JSON.parse(read('tokens/tokens.json'));
const manifest = JSON.parse(read('atom.manifest.json'));

describe('tokens.json version sync (1219 Task 6-2)', () => {
  it('tokens/tokens.json version matches package.json / ATOM_VERSION', () => {
    expect(pkg.version).toBe(ATOM_VERSION);
    expect(tokens.version).toBe(pkg.version);
  });

  it('atom.manifest.json version follows the token registry version', () => {
    expect(manifest.version).toBe(tokens.version);
  });

  it('bump-version syncs tokens/tokens.json alongside package.json', () => {
    const script = read('scripts/bump-version.ts');
    expect(script).toContain("'tokens', 'tokens.json'");
  });

  it('no stale hardcoded 0.14.2 fallback remains in lib/components', () => {
    for (const file of [
      'lib/services/studioEngine.ts',
      'lib/services/studioRegistryServer.ts',
      'lib/tokens/AtomTokenSystem.ts',
      'components/studio/context/StudioContext.tsx',
      'components/tokens/TokensJsonPreviewSection.tsx',
    ]) {
      expect(read(file), file).not.toContain("'0.14.2'");
    }
  });
});
