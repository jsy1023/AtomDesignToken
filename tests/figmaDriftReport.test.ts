import { describe, expect, it } from 'vitest';
import {
  buildDriftReport,
  formatDriftReportLines,
  type FigmaComponentSnapshot,
  type FigmaVariableSnapshot,
} from '../packages/figma-plugin/src/driftReport';
import {
  componentFingerprint,
  computeManifestContentHash,
  decodeVariantNamesStamp,
  encodeVariantNamesStamp,
  type AtomManifestLike,
  type ManifestComponentLike,
} from '../packages/figma-plugin/src/manifestSync';

function button(overrides: Partial<ManifestComponentLike> = {}): ManifestComponentLike {
  return {
    id: 'button',
    name: 'Button',
    sourceHash: 'abc123',
    variants: ['primary', 'destructive'],
    types: ['solid', 'outline'],
    tokenBindings: { primary: { background: '--atom-color-primary' } },
    tokenRefs: ['--atom-color-primary'],
    tokenValueHash: 'value-hash-1',
    figma: {
      componentSetName: 'Button',
      variantProperties: { variant: ['primary', 'destructive'], type: ['solid', 'outline'] },
    },
    ...overrides,
  };
}

function manifestWith(
  components: ManifestComponentLike[],
  tokenIds = ['--atom-color-primary']
): AtomManifestLike {
  const withoutHash: Record<string, unknown> = {
    schemaVersion: 1,
    name: 'atomsystem',
    version: '0.0.0',
    tokens: { ids: tokenIds },
    components,
    templates: [],
    hashes: {},
  };
  return {
    ...(withoutHash as AtomManifestLike),
    contentHash: computeManifestContentHash(withoutHash),
  };
}

function syncedButton(
  manifest: AtomManifestLike,
  overrides: Partial<FigmaComponentSnapshot> = {}
): FigmaComponentSnapshot {
  return {
    nodeId: '1:1',
    name: 'AtomSystem / Button',
    isComponentSet: true,
    manifestId: 'button',
    fingerprint: componentFingerprint(manifest.components[0]),
    contentHash: manifest.contentHash,
    sceneHash: 'scene-1',
    variantNames: ['variant=primary, type=solid', 'variant=destructive, type=solid'],
    ...overrides,
  };
}

function syncedVariable(
  manifest: AtomManifestLike,
  overrides: Partial<FigmaVariableSnapshot> = {}
): FigmaVariableSnapshot {
  return {
    variableId: 'v1',
    name: 'atom/color/primary',
    tokenId: '--atom-color-primary',
    contentHash: manifest.contentHash,
    ...overrides,
  };
}

describe('figma drift report core', () => {
  it('reports in-sync when stamps, name, and variants match', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest)],
      variables: [syncedVariable(manifest)],
    });
    expect(report.clean).toBe(true);
    expect(report.counts['in-sync']).toBe(2);
    expect(formatDriftReportLines(report).join('\n')).toContain('일치합니다');
  });

  it('classifies a token value change as code-changed via fingerprint', () => {
    const before = manifestWith([button()]);
    const stamp = syncedButton(before);
    // Only the resolved token value changed; bindings/names identical.
    const after = manifestWith([button({ tokenValueHash: 'value-hash-2' })]);
    const report = buildDriftReport(after, {
      components: [stamp],
      variables: [syncedVariable(after)],
    });
    const entry = report.entries.find((e) => e.id === 'button');
    expect(entry?.status).toBe('code-changed');
    expect(entry?.suggestedAction).toBe('re-sync-from-code');
    expect(entry?.evidence.join(' ')).toContain('fingerprint changed');
  });

  it('classifies a scene hash change as code-changed', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest, { currentSceneHash: 'scene-2' })],
      variables: [syncedVariable(manifest)],
    });
    expect(report.entries.find((e) => e.id === 'button')?.status).toBe('code-changed');
  });

  it('detects a Figma-side rename without suggesting silent overwrite', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest, { name: 'My Custom Button' })],
      variables: [syncedVariable(manifest)],
    });
    const entry = report.entries.find((e) => e.id === 'button');
    expect(entry?.status).toBe('figma-renamed');
    expect(entry?.suggestedAction).toBe('rename-back-or-keep');
    expect(entry?.evidence.join(' ')).toContain('My Custom Button');
  });

  it('rename wins over code-changed so user design work surfaces first', () => {
    const before = manifestWith([button()]);
    const stamp = syncedButton(before, { name: 'Renamed In Figma' });
    const after = manifestWith([button({ tokenValueHash: 'value-hash-2' })]);
    const report = buildDriftReport(after, {
      components: [stamp],
      variables: [syncedVariable(after)],
    });
    expect(report.entries.find((e) => e.id === 'button')?.status).toBe('figma-renamed');
  });

  it('detects variant divergence against expected variant names', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [
        syncedButton(manifest, {
          variantNames: ['variant=primary, type=solid', 'variant=custom, type=solid'],
          expectedVariantNames: ['variant=primary, type=solid', 'variant=destructive, type=solid'],
        }),
      ],
      variables: [syncedVariable(manifest)],
    });
    const entry = report.entries.find((e) => e.id === 'button');
    expect(entry?.status).toBe('figma-renamed');
    expect(entry?.evidence.join(' ')).toContain('variants missing in Figma');
    expect(entry?.evidence.join(' ')).toContain('variants only in Figma');
  });

  it('classifies a gone node and an empty variant set as figma-missing', () => {
    const manifest = manifestWith([button()]);
    const gone = buildDriftReport(manifest, {
      components: [syncedButton(manifest, { present: false })],
      variables: [syncedVariable(manifest)],
    });
    expect(gone.entries.find((e) => e.id === 'button')?.status).toBe('figma-missing');

    const empty = buildDriftReport(manifest, {
      components: [syncedButton(manifest, { variantNames: [] })],
      variables: [syncedVariable(manifest)],
    });
    expect(empty.entries.find((e) => e.id === 'button')?.status).toBe('figma-missing');
  });

  it('reports removed-from-manifest stamps and keeps them', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [
        syncedButton(manifest),
        {
          nodeId: '9:9',
          name: 'AtomSystem / OldCard',
          isComponentSet: true,
          manifestId: 'old-card',
          fingerprint: 'deadbeef',
        },
      ],
      variables: [syncedVariable(manifest)],
    });
    const entry = report.entries.find((e) => e.id === 'old-card');
    expect(entry?.status).toBe('removed-from-manifest');
    expect(entry?.suggestedAction).toBe('keep-as-is');
  });

  it('reports never-synced components and tokens', () => {
    const manifest = manifestWith([button()], ['--atom-color-primary', '--atom-space-4']);
    const report = buildDriftReport(manifest, { components: [], variables: [] });
    expect(report.counts['never-synced']).toBe(3);
    expect(report.clean).toBe(false);
  });

  it('reports unknown variable stamps for manual inspection', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest)],
      variables: [
        syncedVariable(manifest),
        { variableId: 'v9', name: 'foreign', tokenId: '--not-a-token', contentHash: 'x' },
      ],
    });
    const entry = report.entries.find((e) => e.id === '--not-a-token');
    expect(entry?.status).toBe('unknown-stamp');
    expect(entry?.suggestedAction).toBe('inspect-manually');
  });

  it('classifies a variable synced under an older manifest as code-changed', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest)],
      variables: [syncedVariable(manifest, { contentHash: 'older-hash' })],
    });
    expect(
      report.entries.find((e) => e.kind === 'variable')?.status
    ).toBe('code-changed');
  });

  it('stamped expected variants: matching names stay in-sync, renamed variant is detected', () => {
    const manifest = manifestWith([button()]);
    const stamp = encodeVariantNamesStamp([
      'variant=primary, type=solid',
      'variant=destructive, type=solid',
    ]);

    const matching = buildDriftReport(manifest, {
      components: [
        syncedButton(manifest, { expectedVariantNames: decodeVariantNamesStamp(stamp) }),
      ],
      variables: [syncedVariable(manifest)],
    });
    expect(matching.entries.find((e) => e.id === 'button')?.status).toBe('in-sync');
    expect(matching.clean).toBe(true);

    const renamed = buildDriftReport(manifest, {
      components: [
        syncedButton(manifest, {
          variantNames: ['variant=primary, type=solid', 'variant=custom, type=solid'],
          expectedVariantNames: decodeVariantNamesStamp(stamp),
        }),
      ],
      variables: [syncedVariable(manifest)],
    });
    const entry = renamed.entries.find((e) => e.id === 'button');
    expect(entry?.status).toBe('figma-renamed');
    expect(entry?.evidence.join(' ')).toContain(
      'variants missing in Figma: variant=destructive, type=solid'
    );
    expect(entry?.evidence.join(' ')).toContain(
      'variants only in Figma: variant=custom, type=solid'
    );
  });

  it('legacy node without a variant stamp gets no false figma-renamed', () => {
    const manifest = manifestWith([button()]);
    for (const stamp of [undefined, '', 'corrupted{']) {
      const report = buildDriftReport(manifest, {
        components: [
          syncedButton(manifest, {
            variantNames: ['variant=primary, type=solid', 'variant=custom, type=solid'],
            expectedVariantNames: decodeVariantNamesStamp(stamp),
          }),
        ],
        variables: [syncedVariable(manifest)],
      });
      expect(report.entries.find((e) => e.id === 'button')?.status).toBe('in-sync');
    }
  });

  it('formats divergence lines with evidence and the no-mutation note', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest, { name: 'Renamed' })],
      variables: [],
    });
    const lines = formatDriftReportLines(report);
    expect(lines[0]).toContain('drift 검사');
    expect(lines.some((l) => l.includes('[figma-renamed] component button'))).toBe(true);
    expect(lines.some((l) => l.includes('[never-synced] variable --atom-color-primary'))).toBe(true);
    expect(lines[lines.length - 1]).toContain('아무것도 바꾸지 않았습니다');
  });
});

describe('drift: slot hosts + instructions', () => {
  it('missing slot host is code-changed; present/legacy host is in-sync', () => {
    const card = button({ id: 'card', name: 'Card', slots: ['default'] });
    const manifest = manifestWith([card]);
    const base = syncedButton(manifest, { name: 'AtomSystem / Card', manifestId: 'card' });
    const missing = buildDriftReport(manifest, {
      components: [{ ...base, slotHostNames: [] }],
      variables: [syncedVariable(manifest)],
    });
    expect(missing.entries[0].status).toBe('code-changed');
    expect(missing.entries[0].evidence.join(' ')).toContain('slot:default');
    for (const hosts of [['slot:default'], ['slot/default'], ['AtomSlot / default']]) {
      const ok = buildDriftReport(manifest, {
        components: [{ ...base, slotHostNames: hosts }],
        variables: [syncedVariable(manifest)],
      });
      expect(ok.entries[0].status).toBe('in-sync');
    }
    // Not collected (legacy) => no false drift.
    const legacy = buildDriftReport(manifest, {
      components: [base],
      variables: [syncedVariable(manifest)],
    });
    expect(legacy.entries[0].status).toBe('in-sync');
  });

  it('instructions drift entries classify missing/stale/in-sync', () => {
    const manifest = manifestWith([button()]);
    const report = buildDriftReport(manifest, {
      components: [syncedButton(manifest)],
      variables: [syncedVariable(manifest)],
      instructions: [
        { target: 'AGENTS.md', present: true, inSync: true },
        { target: 'CLAUDE.md', present: true, inSync: false },
        { target: 'GEMINI.md', present: false, inSync: false },
      ],
    });
    const byId = Object.fromEntries(report.entries.filter((e) => e.kind === 'instructions').map((e) => [e.id, e.status]));
    expect(byId).toEqual({ 'AGENTS.md': 'in-sync', 'CLAUDE.md': 'code-changed', 'GEMINI.md': 'never-synced' });
    expect(report.clean).toBe(false);
    expect(formatDriftReportLines(report).join('\n')).toContain('instructions CLAUDE.md');
  });
});
