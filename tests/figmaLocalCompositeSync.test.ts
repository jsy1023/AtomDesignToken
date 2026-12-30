import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  componentFingerprint,
  computeManifestContentHash,
  planCompositeSync,
  validateAtomManifest,
  type AtomManifestLike,
  type ManifestComponentLike,
} from '../packages/figma-plugin/src/manifestSync';

function comp(overrides: Partial<ManifestComponentLike>): ManifestComponentLike {
  return { id: 'button', name: 'Button', variants: ['primary'], types: ['solid'], ...overrides };
}

function manifestWith(components: ManifestComponentLike[]): AtomManifestLike {
  const withoutHash: Record<string, unknown> = {
    schemaVersion: 1,
    name: 'atomsystem',
    version: '0.0.0',
    tokens: { ids: [] },
    components,
    templates: [],
    hashes: {},
  };
  return {
    ...(withoutHash as AtomManifestLike),
    contentHash: computeManifestContentHash(withoutHash),
  };
}

const shell = comp({
  id: 'logsaver-shell',
  name: 'LogsaverShell',
  origin: 'local',
  sourcePath: 'src/components/shell/LogsaverShell.tsx',
  composedOf: ['navbar', 'sidebar', 'button', 'sidebar-search'],
  props: ['title', 'collapsed'],
  requiredProps: ['title'],
});
const manifest = manifestWith([
  shell,
  comp({ id: 'sidebar-search', name: 'SidebarSearch', origin: 'local', composedOf: [] }),
  comp({ id: 'navbar', name: 'Navbar', origin: 'package' }),
  comp({ id: 'sidebar', name: 'Sidebar', origin: 'package' }),
  comp({ id: 'button', name: 'Button', origin: 'package' }),
]);

describe('figma local composite component sync', () => {
  it('validates a manifest with local composedOf components', () => {
    const result = validateAtomManifest(manifest);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects composedOf pointing at a component missing from the manifest', () => {
    const broken = manifestWith([
      comp({ id: 'logsaver-shell', origin: 'local', composedOf: ['ghost'] }),
    ]);
    const result = validateAtomManifest(broken);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toContain('ghost');
  });

  it('rejects malformed origin/composedOf instead of syncing silently', () => {
    const broken = manifestWith([
      comp({ id: 'x-comp', origin: 'weird' as never, composedOf: 'button' as never }),
      comp({ id: 'button' }),
    ]);
    const result = validateAtomManifest(broken);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('fingerprint changes when composedOf or props change', () => {
    const base = componentFingerprint(shell);
    expect(componentFingerprint({ ...shell, composedOf: ['navbar'] })).not.toBe(base);
    expect(componentFingerprint({ ...shell, props: ['title'] })).not.toBe(base);
    expect(componentFingerprint({ ...shell, origin: 'package' })).not.toBe(base);
    // Order of composedOf entries is not a change.
    expect(
      componentFingerprint({ ...shell, composedOf: [...(shell.composedOf ?? [])].reverse() })
    ).toBe(base);
  });

  it('plans dependencies before the composite in instances mode', () => {
    const plan = planCompositeSync(manifest, ['logsaver-shell', 'button'], 'instances');
    const ids = plan.entries.map((e) => e.componentId);
    expect(ids.indexOf('button')).toBeLessThan(ids.indexOf('logsaver-shell'));
    const shellEntry = plan.entries.find((e) => e.componentId === 'logsaver-shell');
    expect(shellEntry?.mode).toBe('instances');
    expect(shellEntry?.dependencies).toEqual(['navbar', 'sidebar', 'button', 'sidebar-search']);
    // Dependencies not selected are still reported so the adapter can
    // resolve them from existing Figma nodes or fail loudly.
    expect(shellEntry?.unselectedDependencies).toEqual(['navbar', 'sidebar', 'sidebar-search']);
    expect(plan.errors).toEqual([]);
  });

  it('component-set mode keeps the composite independent', () => {
    const plan = planCompositeSync(manifest, ['logsaver-shell'], 'component-set');
    expect(plan.entries[0].mode).toBe('component-set');
  });

  it('reports composition cycles instead of looping', () => {
    const cyclic = manifestWith([
      comp({ id: 'a-comp', origin: 'local', composedOf: ['b-comp'] }),
      comp({ id: 'b-comp', origin: 'local', composedOf: ['a-comp'] }),
    ]);
    const plan = planCompositeSync(cyclic, ['a-comp', 'b-comp'], 'instances');
    expect(plan.errors.join(' ')).toContain('cycle');
  });

  it('plugin UI marks local components and offers the composite mode choice', () => {
    const ui = fs.readFileSync(
      path.join(process.cwd(), 'packages/figma-plugin/src/ui.html'),
      'utf-8'
    );
    expect(ui).toContain('compositeModeSelect');
    expect(ui).toContain('인스턴스 조합 프레임');
    expect(ui).toContain('독립 ComponentSet');
    expect(ui).toContain('Local');
  });
});

describe('figma composite adapter mode handling (source contract)', () => {
  const adapter = fs.readFileSync(
    path.join(__dirname, '..', 'packages/figma-plugin/src/code.ts'),
    'utf8'
  );

  it('replaces the old node when the composite sync mode changes', () => {
    expect(adapter).toContain("compositeEntryPre.mode === 'instances'");
    expect(adapter).toContain("compositeEntryPre.mode === 'component-set'");
    expect(adapter).toContain('(existingNode as SceneNode).remove()');
  });

  it('embeds nested instance-frame composites by cloning, not createInstance', () => {
    expect(adapter).toContain("depNode.type === 'FRAME'");
    expect(adapter).toContain('frame.appendChild(depNode.clone())');
  });
});
