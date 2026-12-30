import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  resolveManifestPaths,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { computeManifestContentHash } from '../packages/figma-plugin/src/manifestSync';

const roots: string[] = [];
function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-components-dirs-'));
  roots.push(root);
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function mkdir(root: string, rel: string) {
  fs.mkdirSync(path.join(root, rel), { recursive: true });
}

/** Writes a checksum-valid manifest whose outputs.componentsDir is `dir`. */
function seedManifestComponentsDir(root: string, dir: string) {
  const { registry } = loadProjectRegistry(root);
  writeAtomManifest(root, registry);
  const manifestPath = path.join(root, 'atom.manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  manifest.outputs.componentsDir = dir;
  manifest.contentHash = computeManifestContentHash(manifest);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
}

describe('resolveManifestPaths componentsRelDirs', () => {
  it('includes components/ui and src/components, dropping the ancestor components dir', () => {
    const root = fixture();
    mkdir(root, 'components/ui');
    mkdir(root, 'src/components/shell');
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual([
      'components/ui',
      'src/components',
    ]);
  });

  it('falls back to a bare components dir when it is the only candidate', () => {
    const root = fixture();
    mkdir(root, 'components/shell');
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual(['components']);
  });

  it('returns no dirs when no candidate exists', () => {
    const root = fixture();
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual([]);
  });

  it('prioritizes a custom manifest componentsDir and preserves it on regeneration', () => {
    const root = fixture();
    mkdir(root, 'widgets/local');
    mkdir(root, 'src/components');
    seedManifestComponentsDir(root, 'widgets/local');
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual([
      'widgets/local',
      'src/components',
    ]);
    const { registry } = loadProjectRegistry(root);
    const { manifest } = buildAtomManifest(root, registry);
    expect(manifest.outputs.componentsDir).toBe('widgets/local');
  });

  it('ignores a manifest componentsDir escaping the project root', () => {
    const root = fixture();
    mkdir(root, 'src/components');
    seedManifestComponentsDir(root, '../outside');
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual(['src/components']);
    const { registry } = loadProjectRegistry(root);
    const { manifest } = buildAtomManifest(root, registry);
    expect(manifest.outputs.componentsDir).toBe('components/ui');
  });

  it('ignores a manifest componentsDir that does not exist', () => {
    const root = fixture();
    mkdir(root, 'src/components');
    seedManifestComponentsDir(root, 'missing/dir');
    expect(resolveManifestPaths(root).componentsRelDirs).toEqual(['src/components']);
  });
});
