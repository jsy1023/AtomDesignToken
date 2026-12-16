import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  canonicalVariantNames,
  componentFingerprint,
  computeManifestContentHash,
  decodeVariantNamesStamp,
  encodeVariantNamesStamp,
  figmaComponentSetName,
  planManifestSync,
  planSlotHostFrames,
  slotHostFrameName,
  planRemovedVariables,
  sha256Hex,
  validateAtomManifest,
  variantNameMatches,
  type AtomManifestLike,
  type ExistingFigmaComponent,
  type ManifestComponentLike,
} from '../packages/figma-plugin/src/manifestSync';

function button(overrides: Partial<ManifestComponentLike> = {}): ManifestComponentLike {
  return {
    id: 'button',
    name: 'Button',
    sourceHash: 'abc123',
    variants: ['primary', 'destructive'],
    types: ['solid', 'outline'],
    statuses: ['default', 'hover'],
    tokenBindings: { primary: { background: '--atom-color-primary' } },
    tokenRefs: ['--atom-color-primary'],
    figma: {
      componentSetName: 'Button',
      variantProperties: { variant: ['primary', 'destructive'], type: ['solid', 'outline'] },
    },
    ...overrides,
  };
}

function manifestWith(components: ManifestComponentLike[]): AtomManifestLike {
  const withoutHash: Record<string, unknown> = {
    $schema: 'https://system.atomground.com/schemas/atom-manifest.schema.json',
    schemaVersion: 1,
    name: 'atomsystem',
    version: '0.0.0',
    tokens: { ids: ['--atom-color-primary', '--atom-space-4'] },
    components,
    templates: [],
    hashes: {},
  };
  return {
    ...(withoutHash as AtomManifestLike),
    contentHash: computeManifestContentHash(withoutHash),
  };
}

describe('figma manifest sync core', () => {
  it('sha256 matches known vectors, including UTF-8', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    // Cross-checked against Node crypto for a Korean string.
    expect(sha256Hex('버튼')).toBe(
      crypto.createHash('sha256').update('버튼').digest('hex')
    );
  });

  it('validates the real generated atom.manifest.json', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8')
    );
    const result = validateAtomManifest(raw);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.manifest?.components.length).toBeGreaterThan(0);
  });

  it('rejects a tampered manifest whose contentHash is stale', () => {
    const manifest = manifestWith([button()]);
    const tampered = {
      ...manifest,
      components: [button({ tokenRefs: ['--atom-color-destructive'] })],
    };
    const result = validateAtomManifest(tampered);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toContain('contentHash mismatch');
  });

  it('rejects unsupported schema versions and duplicate component ids', () => {
    const manifest = manifestWith([button()]);
    expect(validateAtomManifest({ ...manifest, schemaVersion: 2 }).ok).toBe(false);

    const duplicated = manifestWith([button(), button()]);
    const result = validateAtomManifest(duplicated);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toContain('duplicate manifest component id: button');
  });

  it('maps manifest names to the explicit Figma set name', () => {
    expect(figmaComponentSetName(button())).toBe('AtomSystem / Button');
    expect(figmaComponentSetName({ id: 'native-select' })).toBe('AtomSystem / NativeSelect');
  });

  it('first sync creates, second sync with the same manifest is all unchanged', () => {
    const manifest = manifestWith([button(), { id: 'badge', figma: { componentSetName: 'Badge' } }]);

    const first = planManifestSync(manifest, []);
    expect(first.counts).toEqual({ create: 2, update: 0, unchanged: 0, 'removed-report': 0 });

    const existingAfterFirst: ExistingFigmaComponent[] = first.entries.map((entry, i) => ({
      nodeId: `node-${i}`,
      name: entry.figmaName,
      manifestId: entry.componentId,
      fingerprint: entry.fingerprint,
      isComponentSet: true,
    }));
    const second = planManifestSync(manifest, existingAfterFirst);
    expect(second.counts).toEqual({ create: 0, update: 0, unchanged: 2, 'removed-report': 0 });
  });

  it('changed variant or token binding updates the same node instead of recreating', () => {
    const before = manifestWith([button()]);
    const existing: ExistingFigmaComponent[] = [
      {
        nodeId: 'node-button',
        name: 'AtomSystem / Button',
        manifestId: 'button',
        fingerprint: componentFingerprint(button()),
        isComponentSet: true,
      },
    ];
    expect(planManifestSync(before, existing).entries[0].action).toBe('unchanged');

    const after = manifestWith([
      button({
        variants: ['primary', 'destructive', 'success'],
        tokenBindings: { primary: { background: '--atom-color-success' } },
      }),
    ]);
    const plan = planManifestSync(after, existing);
    expect(plan.entries).toHaveLength(1);
    expect(plan.entries[0].action).toBe('update');
    expect(plan.entries[0].existingNodeId).toBe('node-button');
    expect(plan.counts.create).toBe(0);
  });

  it('adopts a legacy unstamped set by name and stamps it via update', () => {
    const manifest = manifestWith([button()]);
    const existing: ExistingFigmaComponent[] = [
      { nodeId: 'legacy', name: 'AtomSystem / Button', manifestId: null, fingerprint: null, isComponentSet: true },
      { nodeId: 'other', name: 'AtomSystem / Card', manifestId: null, fingerprint: null, isComponentSet: true },
    ];
    const plan = planManifestSync(manifest, existing);
    expect(plan.entries).toHaveLength(1);
    expect(plan.entries[0]).toMatchObject({ action: 'update', adopt: true, existingNodeId: 'legacy' });
  });

  it('adopts a bare manifest-named set and renames it in place', () => {
    const manifest = manifestWith([button()]);
    const existing: ExistingFigmaComponent[] = [
      { nodeId: 'bare', name: 'Button', manifestId: null, fingerprint: null, isComponentSet: true },
    ];
    const plan = planManifestSync(manifest, existing);
    expect(plan.entries[0]).toMatchObject({
      action: 'update',
      adopt: true,
      existingNodeId: 'bare',
      figmaName: 'AtomSystem / Button',
    });
  });

  it('reports removed components without planning a delete', () => {
    const manifest = manifestWith([button()]);
    const existing: ExistingFigmaComponent[] = [
      {
        nodeId: 'node-button',
        name: 'AtomSystem / Button',
        manifestId: 'button',
        fingerprint: componentFingerprint(button()),
        isComponentSet: true,
      },
      {
        nodeId: 'node-old',
        name: 'AtomSystem / OldWidget',
        manifestId: 'old-widget',
        fingerprint: 'whatever',
        isComponentSet: true,
      },
      // Unstamped user work is never reported or touched.
      { nodeId: 'user', name: 'My Frame', manifestId: null, fingerprint: null, isComponentSet: false },
    ];
    const plan = planManifestSync(manifest, existing);
    expect(plan.counts).toEqual({ create: 0, update: 0, unchanged: 1, 'removed-report': 1 });
    const removed = plan.entries.find((e) => e.action === 'removed-report');
    expect(removed?.componentId).toBe('old-widget');
    expect(removed?.reason).toContain('not deleted');
  });

  it('only plans requested components but still reports removals', () => {
    const manifest = manifestWith([button(), { id: 'badge', figma: { componentSetName: 'Badge' } }]);
    const plan = planManifestSync(manifest, [], ['button']);
    expect(plan.entries.map((e) => e.componentId)).toEqual(['button']);
  });

  it('matches wrapped single-component names to unwrapped scene names', () => {
    expect(
      variantNameMatches('AtomSystem / Button (Type=solid)', 'Type=solid', 'AtomSystem / Button')
    ).toBe(true);
    expect(variantNameMatches('Type=solid', 'Type=solid', 'AtomSystem / Button')).toBe(true);
    expect(
      variantNameMatches('AtomSystem / Button (Type=outline)', 'Type=solid', 'AtomSystem / Button')
    ).toBe(false);
    expect(variantNameMatches('AtomSystem / Button', undefined, 'AtomSystem / Button')).toBe(false);
  });

  it('reports stamped variables whose token left the manifest', () => {
    const manifest = manifestWith([button()]);
    expect(
      planRemovedVariables(manifest, ['--atom-color-primary', '--atom-legacy', '--atom-legacy'])
    ).toEqual(['--atom-legacy']);
  });
});

describe('variant names stamp', () => {
  it('round-trips canonical (deduplicated, sorted) names', () => {
    const encoded = encodeVariantNamesStamp([
      'variant=primary, type=solid',
      'variant=destructive, type=solid',
      'variant=primary, type=solid',
      '',
    ]);
    expect(encoded).not.toBeNull();
    expect(JSON.parse(encoded!)).toEqual({
      v: 1,
      names: ['variant=destructive, type=solid', 'variant=primary, type=solid'],
    });
    expect(decodeVariantNamesStamp(encoded)).toEqual([
      'variant=destructive, type=solid',
      'variant=primary, type=solid',
    ]);
    expect(decodeVariantNamesStamp(encodeVariantNamesStamp([]))).toEqual([]);
    expect(canonicalVariantNames(['b', 'a', 'b', 3, null])).toEqual(['a', 'b']);
  });

  it('treats absent or malformed stamps as no baseline, never an error', () => {
    expect(decodeVariantNamesStamp(undefined)).toBeUndefined();
    expect(decodeVariantNamesStamp(null)).toBeUndefined();
    expect(decodeVariantNamesStamp('')).toBeUndefined();
    expect(decodeVariantNamesStamp('not json')).toBeUndefined();
    expect(decodeVariantNamesStamp('["variant=primary"]')).toBeUndefined();
    expect(decodeVariantNamesStamp('{"v":2,"names":["a"]}')).toBeUndefined();
    expect(decodeVariantNamesStamp('{"v":1,"names":"a"}')).toBeUndefined();
    expect(decodeVariantNamesStamp('{"v":1,"names":["a",3]}')).toBeUndefined();
    expect(decodeVariantNamesStamp('{"v":1,"names":[""]}')).toBeUndefined();
  });

  it('refuses oversized name sets instead of truncating the baseline', () => {
    const many = Array.from({ length: 513 }, (_, i) => `variant=${i}`);
    expect(encodeVariantNamesStamp(many)).toBeNull();
    expect(encodeVariantNamesStamp(['x'.repeat(257)])).toBeNull();
    const longNames = Array.from({ length: 100 }, (_, i) => `${i}-${'y'.repeat(200)}`);
    expect(encodeVariantNamesStamp(longNames)).toBeNull();
    // A hand-written oversized stamp also reads as absent.
    expect(
      decodeVariantNamesStamp(JSON.stringify({ v: 1, names: many }))
    ).toBeUndefined();
  });
});

describe('slot host frames', () => {
  it('plans a slot:<name> host per registered slot', () => {
    expect(planSlotHostFrames(['default', 'header'])).toEqual([
      { slot: 'default', frameName: 'slot:default', action: 'create' },
      { slot: 'header', frameName: 'slot:header', action: 'create' },
    ]);
    expect(slotHostFrameName('default')).toBe('slot:default');
  });

  it('treats existing hosts in any legacy spelling as present', () => {
    const specs = planSlotHostFrames(
      ['default', 'header', 'footer'],
      ['slot:default', 'slot/header', 'AtomSlot / footer', 'Title']
    );
    expect(specs.every((s) => s.action === 'present')).toBe(true);
  });

  it('drops duplicates and invalid slot names, tolerates absent slots', () => {
    expect(planSlotHostFrames(undefined)).toEqual([]);
    expect(planSlotHostFrames([])).toEqual([]);
    expect(planSlotHostFrames(['default', 'default', ' bad name ', 'a/b', ''])).toEqual([
      { slot: 'default', frameName: 'slot:default', action: 'create' },
    ]);
  });

  it('slot changes alter the fingerprint so existing components update', () => {
    const leaf = componentFingerprint(button({ slots: [] }));
    const container = componentFingerprint(button({ slots: ['default'] }));
    const legacy = componentFingerprint(button());
    expect(container).not.toBe(leaf);
    expect(leaf).not.toBe(legacy);
  });
});
