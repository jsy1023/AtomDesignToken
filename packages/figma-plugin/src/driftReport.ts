// Pure Figma-side drift detection core for the AtomSystem Figma plugin.
//
// Detection and reporting only. The Figma-to-code round-trip direction is
// not confirmed, so nothing here mutates either side: every divergence is
// classified with its evidence and a *suggested* reconciliation action that
// a human (or a future explicit UI choice) must pick. In particular a
// Figma-side rename or edit is never silently overwritten by a re-sync
// suggestion, and a component/variable that left the manifest is reported,
// never deleted.
//
// Inputs are the current manifest plus a snapshot of what the adapter found
// in the document: component sets/components and variables carrying the
// pluginData stamps written by the idempotent sync (manifest id,
// fingerprint, contentHash, sceneHash / token id). No Figma or Node APIs,
// so the root Vitest suite covers the classification outside Figma.

import {
  componentFingerprint,
  planSlotHostFrames,
  figmaComponentSetName,
  isLegacySingleComponentName,
  legacyFigmaNames,
  type AtomManifestLike,
  type ManifestComponentLike,
} from './manifestSync';

export type DriftStatus =
  | 'in-sync'
  | 'code-changed'
  | 'figma-renamed'
  | 'figma-missing'
  | 'removed-from-manifest'
  | 'never-synced'
  | 'unknown-stamp';

export type ReconciliationAction =
  | 'none'
  | 're-sync-from-code'
  | 'rename-back-or-keep'
  | 're-sync-or-keep-missing'
  | 'keep-as-is'
  | 'remove-manually'
  | 'sync-first-time'
  | 'inspect-manually';

export interface FigmaComponentSnapshot {
  nodeId: string;
  name: string;
  isComponentSet: boolean;
  /** pluginData stamps; empty/absent when never synced by this plugin. */
  manifestId?: string | null;
  fingerprint?: string | null;
  contentHash?: string | null;
  sceneHash?: string | null;
  /** Variant child names for a component set, when collected. */
  variantNames?: string[];
  /**
   * Variant names stamped at the last sync (post-sync baseline), when the
   * node carries the stamp. Compared exactly when present; absent on
   * legacy nodes synced before the stamp existed.
   */
  expectedVariantNames?: string[];
  /** Current captured-scene hash, when a caller computed one. */
  currentSceneHash?: string | null;
  /**
   * False when a stamp record exists but the node itself is gone (e.g. an
   * instance whose main component was deleted). Defaults to true; the
   * document adapter only reports nodes it actually found.
   */
  present?: boolean;
  /** Slot host frame names found inside variants; absent = not collected (legacy). */
  slotHostNames?: string[];
}

export interface InstructionsSnapshot {
  target: string;
  present: boolean;
  inSync: boolean;
}

export interface FigmaVariableSnapshot {
  variableId: string;
  name: string;
  /** pluginData token id stamp; empty/absent when not synced by this plugin. */
  tokenId?: string | null;
  contentHash?: string | null;
}

export interface FigmaDriftSnapshot {
  components: FigmaComponentSnapshot[];
  variables: FigmaVariableSnapshot[];
  /** AI instruction block status per target file, when the caller checked. */
  instructions?: InstructionsSnapshot[];
}

export interface DriftEntry {
  kind: 'component' | 'variable' | 'instructions';
  /** Manifest component id or token id; the stamp id for unknown stamps. */
  id: string;
  status: DriftStatus;
  /** Figma node/variable id when one exists. */
  figmaNodeId: string | null;
  /** Current Figma name, when a node/variable exists. */
  figmaName: string | null;
  /** Expected Figma name from the manifest mapping, when registered. */
  expectedName: string | null;
  /** Human-readable evidence: which hash/name/variant set diverged. */
  evidence: string[];
  suggestedAction: ReconciliationAction;
}

export interface DriftReport {
  manifestContentHash: string;
  entries: DriftEntry[];
  counts: Record<DriftStatus, number>;
  /** True when every entry is in-sync. */
  clean: boolean;
}

function shortHash(hash: string | null | undefined): string {
  return hash ? hash.slice(0, 8) : '(none)';
}

function classifyComponent(
  component: ManifestComponentLike,
  manifest: AtomManifestLike,
  matches: FigmaComponentSnapshot[]
): DriftEntry {
  const expectedName = figmaComponentSetName(component);
  const base = {
    kind: 'component' as const,
    id: component.id,
    expectedName,
  };

  if (matches.length === 0) {
    return {
      ...base,
      status: 'never-synced',
      figmaNodeId: null,
      figmaName: null,
      evidence: ['registered in the manifest but no Figma node carries its stamp'],
      suggestedAction: 'sync-first-time',
    };
  }

  const node = matches[0];
  const evidence: string[] = [];
  if (matches.length > 1) {
    evidence.push(
      `${matches.length} Figma nodes carry the same manifest stamp (${matches
        .map((m) => m.name)
        .join(', ')}); only the first is classified`
    );
  }

  if (node.present === false) {
    return {
      ...base,
      status: 'figma-missing',
      figmaNodeId: node.nodeId,
      figmaName: node.name,
      evidence: [...evidence, 'stamp record exists but the Figma node is gone'],
      suggestedAction: 're-sync-or-keep-missing',
    };
  }

  // Figma-side divergence first: a rename/variant edit is user design work,
  // so it must surface as its own status instead of being masked by (or
  // silently "fixed" by) a code-side re-sync.
  const acceptedNames = legacyFigmaNames(component);
  const nameDiverges =
    node.isComponentSet &&
    !acceptedNames.includes(node.name) &&
    !isLegacySingleComponentName(component, node.name);
  if (nameDiverges) {
    evidence.push(`Figma name "${node.name}" differs from manifest name "${expectedName}"`);
  }

  let variantsDiverge = false;
  if (node.variantNames) {
    const duplicates = node.variantNames.filter(
      (name, index) => node.variantNames!.indexOf(name) !== index
    );
    if (duplicates.length > 0) {
      variantsDiverge = true;
      evidence.push(`duplicate variant names in Figma: ${[...new Set(duplicates)].join(', ')}`);
    }
    const expectsVariants =
      (component.variants?.length ?? 0) > 0 || (component.types?.length ?? 0) > 0;
    if (node.isComponentSet && expectsVariants && node.variantNames.length === 0) {
      return {
        ...base,
        status: 'figma-missing',
        figmaNodeId: node.nodeId,
        figmaName: node.name,
        evidence: [
          ...evidence,
          'component set has no variants in Figma but the manifest registers variants/types',
        ],
        suggestedAction: 're-sync-or-keep-missing',
      };
    }
    if (node.expectedVariantNames) {
      const missing = node.expectedVariantNames.filter((n) => !node.variantNames!.includes(n));
      const extra = node.variantNames.filter((n) => !node.expectedVariantNames!.includes(n));
      if (missing.length > 0 || extra.length > 0) {
        variantsDiverge = true;
        if (missing.length > 0) evidence.push(`variants missing in Figma: ${missing.join(', ')}`);
        if (extra.length > 0) evidence.push(`variants only in Figma: ${extra.join(', ')}`);
      }
    }
  }

  if (nameDiverges || variantsDiverge) {
    return {
      ...base,
      status: 'figma-renamed',
      figmaNodeId: node.nodeId,
      figmaName: node.name,
      evidence,
      suggestedAction: 'rename-back-or-keep',
    };
  }

  // Code-side divergence: the manifest moved since the stamp was written.
  const fingerprint = componentFingerprint(component);
  const codeEvidence: string[] = [];
  if (!node.fingerprint) {
    codeEvidence.push('node carries a manifest stamp but no fingerprint; cannot verify sync state');
  } else if (node.fingerprint !== fingerprint) {
    codeEvidence.push(
      `fingerprint changed since last sync (stamp ${shortHash(node.fingerprint)} -> manifest ${shortHash(fingerprint)}); includes token value changes via tokenValueHash`
    );
  }
  if (node.slotHostNames && (component.slots?.length ?? 0) > 0) {
    const missingHosts = planSlotHostFrames(component.slots, node.slotHostNames)
      .filter((spec) => spec.action === 'create')
      .map((spec) => spec.frameName);
    if (missingHosts.length > 0) {
      codeEvidence.push(
        `slot host frame(s) missing in Figma: ${missingHosts.join(', ')}; re-sync creates them so plan children land inside instances`
      );
    }
  }
  if (node.currentSceneHash && node.sceneHash && node.currentSceneHash !== node.sceneHash) {
    codeEvidence.push(
      `captured scene changed since last sync (stamp ${shortHash(node.sceneHash)} -> current ${shortHash(node.currentSceneHash)})`
    );
  }
  if (codeEvidence.length > 0) {
    return {
      ...base,
      status: 'code-changed',
      figmaNodeId: node.nodeId,
      figmaName: node.name,
      evidence: [...evidence, ...codeEvidence],
      suggestedAction: 're-sync-from-code',
    };
  }

  if (node.contentHash && node.contentHash !== manifest.contentHash) {
    evidence.push(
      `synced under an older manifest (stamp ${shortHash(node.contentHash)} -> current ${shortHash(manifest.contentHash)}) but this component is unchanged`
    );
  }
  return {
    ...base,
    status: 'in-sync',
    figmaNodeId: node.nodeId,
    figmaName: node.name,
    evidence: evidence.length > 0 ? evidence : ['fingerprint and name match the manifest'],
    suggestedAction: 'none',
  };
}

/**
 * Classifies every registered component/token plus every stamped Figma
 * node/variable. Pure and read-only: it never applies a reconciliation.
 */
export function buildDriftReport(
  manifest: AtomManifestLike,
  snapshot: FigmaDriftSnapshot
): DriftReport {
  const entries: DriftEntry[] = [];
  const registeredIds = new Set(manifest.components.map((c) => c.id));

  const stampedById = new Map<string, FigmaComponentSnapshot[]>();
  for (const node of snapshot.components) {
    if (!node.manifestId) continue;
    const list = stampedById.get(node.manifestId) ?? [];
    list.push(node);
    stampedById.set(node.manifestId, list);
  }

  for (const component of manifest.components) {
    entries.push(classifyComponent(component, manifest, stampedById.get(component.id) ?? []));
  }

  // Stamped components the manifest no longer registers: report only,
  // never delete, so instances keep working.
  for (const [stampId, nodes] of stampedById) {
    if (registeredIds.has(stampId)) continue;
    for (const node of nodes) {
      entries.push({
        kind: 'component',
        id: stampId,
        status: 'removed-from-manifest',
        figmaNodeId: node.nodeId,
        figmaName: node.name,
        expectedName: null,
        evidence: [
          `stamp id "${stampId}" is no longer registered in the manifest`,
          ...(node.fingerprint
            ? []
            : ['stamp has no fingerprint; provenance cannot be verified']),
        ],
        suggestedAction: 'keep-as-is',
      });
    }
  }

  const tokenIds = manifest.tokens?.ids ?? [];
  const knownTokens = new Set(tokenIds);
  const stampedVariables = new Map<string, FigmaVariableSnapshot[]>();
  for (const variable of snapshot.variables) {
    if (!variable.tokenId) continue;
    const list = stampedVariables.get(variable.tokenId) ?? [];
    list.push(variable);
    stampedVariables.set(variable.tokenId, list);
  }

  for (const tokenId of tokenIds) {
    const matches = stampedVariables.get(tokenId) ?? [];
    if (matches.length === 0) {
      entries.push({
        kind: 'variable',
        id: tokenId,
        status: 'never-synced',
        figmaNodeId: null,
        figmaName: null,
        expectedName: tokenId,
        evidence: ['registered token but no Figma variable carries its stamp'],
        suggestedAction: 'sync-first-time',
      });
      continue;
    }
    const variable = matches[0];
    const evidence: string[] = [];
    if (matches.length > 1) {
      evidence.push(`${matches.length} Figma variables carry the same token stamp`);
    }
    if (variable.contentHash && variable.contentHash !== manifest.contentHash) {
      entries.push({
        kind: 'variable',
        id: tokenId,
        status: 'code-changed',
        figmaNodeId: variable.variableId,
        figmaName: variable.name,
        expectedName: tokenId,
        evidence: [
          ...evidence,
          `variable synced under an older manifest (stamp ${shortHash(variable.contentHash)} -> current ${shortHash(manifest.contentHash)}); token value may have changed`,
        ],
        suggestedAction: 're-sync-from-code',
      });
    } else {
      entries.push({
        kind: 'variable',
        id: tokenId,
        status: 'in-sync',
        figmaNodeId: variable.variableId,
        figmaName: variable.name,
        expectedName: tokenId,
        evidence: evidence.length > 0 ? evidence : ['token stamp matches the current manifest'],
        suggestedAction: 'none',
      });
    }
  }

  // Stamped variables whose token id the manifest does not know. Distinct
  // from removed components: token ids are plain strings, so an unknown
  // stamp may be a typo/foreign plugin stamp — inspect, never auto-delete.
  for (const [tokenId, variables] of stampedVariables) {
    if (knownTokens.has(tokenId)) continue;
    for (const variable of variables) {
      entries.push({
        kind: 'variable',
        id: tokenId,
        status: 'unknown-stamp',
        figmaNodeId: variable.variableId,
        figmaName: variable.name,
        expectedName: null,
        evidence: [`variable stamp token id "${tokenId}" is not in the manifest`],
        suggestedAction: 'inspect-manually',
      });
    }
  }

  for (const item of snapshot.instructions ?? []) {
    entries.push({
      kind: 'instructions',
      id: item.target,
      status: !item.present ? 'never-synced' : item.inSync ? 'in-sync' : 'code-changed',
      figmaNodeId: null,
      figmaName: null,
      expectedName: item.target,
      evidence: [
        !item.present
          ? 'generated AI instruction block is missing'
          : item.inSync
            ? 'generated AI instruction block matches the manifest'
            : 'generated AI instruction block is stale vs the manifest; run atomsystem instructions --write',
      ],
      suggestedAction: item.present && item.inSync ? 'none' : 're-sync-from-code',
    });
  }

  const counts: Record<DriftStatus, number> = {
    'in-sync': 0,
    'code-changed': 0,
    'figma-renamed': 0,
    'figma-missing': 0,
    'removed-from-manifest': 0,
    'never-synced': 0,
    'unknown-stamp': 0,
  };
  for (const entry of entries) counts[entry.status]++;

  return {
    manifestContentHash: manifest.contentHash,
    entries,
    counts,
    clean: entries.every((entry) => entry.status === 'in-sync'),
  };
}

const STATUS_ICON: Record<DriftStatus, string> = {
  'in-sync': '✅',
  'code-changed': '🔄',
  'figma-renamed': '✏️',
  'figma-missing': '❓',
  'removed-from-manifest': '🗄️',
  'never-synced': '⬜',
  'unknown-stamp': '⚠️',
};

const ACTION_LABEL: Record<ReconciliationAction, string> = {
  none: '조치 없음',
  're-sync-from-code': '코드에서 다시 동기화하면 갱신됨 (명시적으로 실행할 때만)',
  'rename-back-or-keep': '이름을 되돌리거나 Figma 쪽 이름을 유지 (자동으로 덮지 않음)',
  're-sync-or-keep-missing': '다시 동기화해 복원하거나 없는 상태 유지',
  'keep-as-is': '그대로 유지 (삭제하지 않음)',
  'remove-manually': '필요하면 Figma에서 직접 삭제',
  'sync-first-time': '처음 동기화 필요',
  'inspect-manually': '직접 확인 필요 (자동 삭제하지 않음)',
};

/**
 * Report lines for the plugin UI/log. In-sync entries are summarised in
 * the header count; only divergences get a line each, with evidence and
 * the suggested (never auto-applied) reconciliation.
 */
/** Slot-host status across drift entries, for the plugin Drift tab. */
export function summarizeSlotDrift(report: DriftReport): { missingHostComponentIds: string[]; line: string } {
  const missingHostComponentIds = report.entries
    .filter((e) => e.evidence.some((ev) => ev.includes('slot host frame(s) missing')))
    .map((e) => e.id);
  const line = missingHostComponentIds.length === 0
    ? '🧩 slot host: 누락 없음 (plan 자식이 인스턴스 안에 배치됩니다)'
    : `🧩 slot host 누락 ${missingHostComponentIds.length}개: ${missingHostComponentIds.join(', ')} — 재동기화하면 생성됩니다`;
  return { missingHostComponentIds, line };
}

export function formatDriftReportLines(report: DriftReport): string[] {
  const c = report.counts;
  const lines = [
    `🧭 drift 검사: 일치 ${c['in-sync']} · 코드 변경 ${c['code-changed']} · Figma 이름/변형 변경 ${c['figma-renamed']} · Figma에서 없음 ${c['figma-missing']} · manifest에서 제거됨 ${c['removed-from-manifest']} · 미동기화 ${c['never-synced']} · 알 수 없는 stamp ${c['unknown-stamp']}`,
  ];
  lines.push(summarizeSlotDrift(report).line);
  if (report.clean) {
    lines.push('✅ 모든 등록 컴포넌트·토큰이 manifest와 일치합니다.');
    return lines;
  }
  for (const entry of report.entries) {
    if (entry.status === 'in-sync') continue;
    lines.push(
      `${STATUS_ICON[entry.status]} [${entry.status}] ${entry.kind} ${entry.id}` +
        (entry.figmaName ? ` — Figma: "${entry.figmaName}"` : '') +
        ` · ${entry.evidence.join('; ')}` +
        ` · 제안: ${ACTION_LABEL[entry.suggestedAction]}`
    );
  }
  lines.push('ℹ️ 이 검사는 아무것도 바꾸지 않았습니다. 조정은 명시적으로 선택할 때만 적용됩니다.');
  return lines;
}
