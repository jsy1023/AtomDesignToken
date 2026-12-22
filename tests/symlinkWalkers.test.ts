import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { collectTokenCleanupSources } from '../lib/services/tokenCleanup';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { resolveProjectComponentFile } from '../src/componentPreviewBundler';

const roots: string[] = [];
function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-symlink-walkers-'));
  roots.push(root);
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('symlinked sources in remaining walkers', () => {
  it('token cleanup scans a symlinked source directory once and survives broken links', () => {
    const root = fixture();
    const shared = path.join(root, 'shared');
    fs.mkdirSync(shared);
    fs.writeFileSync(path.join(shared, 'used.css'), '.a{color:var(--atom-text-muted)}');
    fs.mkdirSync(path.join(root, 'components'));
    fs.symlinkSync(shared, path.join(root, 'components', 'linked'), 'dir');
    // Cycle back to an ancestor must not recurse forever or double-count.
    fs.symlinkSync(path.join(root, 'components'), path.join(shared, 'loop'), 'dir');
    fs.symlinkSync(path.join(root, 'missing.css'), path.join(root, 'components', 'broken.css'));

    const sources = collectTokenCleanupSources(root);
    const used = sources.filter((s) => s.text.includes('--atom-text-muted'));
    expect(used).toHaveLength(1);
  });

  it('studio registry discovers symlinked component and spec files', () => {
    const root = fixture();
    const shared = path.join(root, 'shared');
    fs.mkdirSync(shared);
    fs.writeFileSync(path.join(shared, 'Widget.tsx'), 'export function Widget(){return null}');
    fs.mkdirSync(path.join(root, 'components', 'ui'), { recursive: true });
    fs.symlinkSync(path.join(shared, 'Widget.tsx'), path.join(root, 'components', 'ui', 'Widget.tsx'));
    fs.symlinkSync(path.join(root, 'missing.tsx'), path.join(root, 'components', 'ui', 'Broken.tsx'));

    const { registry, discoveredFiles } = loadProjectRegistry(root);
    expect(discoveredFiles).toContain('components/ui/Widget.tsx');
    expect(registry.components.some((c) => c.id === 'widget')).toBe(true);
  });

  it('component preview resolution survives a broken matching symlink', () => {
    const root = fixture();
    fs.mkdirSync(path.join(root, 'components', 'ui'), { recursive: true });
    fs.symlinkSync(path.join(root, 'missing.tsx'), path.join(root, 'components', 'ui', 'Button.tsx'));
    expect(resolveProjectComponentFile(root, 'button')).toBeNull();
  });
});
