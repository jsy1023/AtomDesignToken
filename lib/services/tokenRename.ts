// Token rename safety: dry-run impact report for renaming a token id.
// Renaming is never applied here — the report lists every place that
// would break (component bindings, template refs, SSOT alias values)
// so a human/AI can decide before touching the SSOT. Pure functions.

import type { AtomManifest } from './atomManifest';

export interface TokenRenameImpact {
  oldId: string;
  newId: string;
  /** False when oldId is not a registered token. */
  oldExists: boolean;
  /** True when newId already exists (rename would collide). */
  newCollides: boolean;
  /** Component ids binding the old token. */
  componentIds: string[];
  /** Template ids referencing the old token. */
  templateIds: string[];
  /** JSON paths in the SSOT whose string value references the old id. */
  ssotReferencePaths: string[];
  /** Safe to rename (old exists, no collision); impact may still be > 0. */
  safe: boolean;
}

function collectSsotRefs(node: unknown, oldId: string, path: string, out: string[]): void {
  if (typeof node === 'string') {
    if (node.includes(oldId)) out.push(path);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, i) => collectSsotRefs(item, oldId, `${path}[${i}]`, out));
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      collectSsotRefs(value, oldId, path ? `${path}.${key}` : key, out);
    }
  }
}

export function planTokenRename(
  manifest: AtomManifest,
  ssot: unknown,
  oldId: string,
  newId: string,
): TokenRenameImpact {
  const ids = new Set(manifest.tokens.ids);
  const componentIds = manifest.components
    .filter((c) => (c.tokenRefs ?? []).includes(oldId))
    .map((c) => c.id)
    .sort();
  const templateIds = (manifest.templates as Array<{ id: string; tokenRefs?: string[] }>)
    .filter((t) => (t.tokenRefs ?? []).includes(oldId))
    .map((t) => t.id)
    .sort();
  const ssotReferencePaths: string[] = [];
  collectSsotRefs(ssot, oldId, '', ssotReferencePaths);
  const oldExists = ids.has(oldId);
  const newCollides = ids.has(newId);
  return {
    oldId,
    newId,
    oldExists,
    newCollides,
    componentIds,
    templateIds,
    ssotReferencePaths,
    safe: oldExists && !newCollides && oldId !== newId,
  };
}

export function formatTokenRenameLines(impact: TokenRenameImpact): string[] {
  const lines = [`🔎 토큰 이름 변경 dry-run: ${impact.oldId} → ${impact.newId} (아무것도 바꾸지 않았어요)`];
  if (!impact.oldExists) lines.push(`❌ 기존 토큰이 없어요: ${impact.oldId}`);
  if (impact.newCollides) lines.push(`❌ 새 이름이 이미 존재해요: ${impact.newId}`);
  if (impact.oldId === impact.newId) lines.push('❌ 기존 이름과 새 이름이 같아요');
  lines.push(`- 영향 컴포넌트 ${impact.componentIds.length}개${impact.componentIds.length ? `: ${impact.componentIds.join(', ')}` : ''}`);
  lines.push(`- 영향 템플릿 ${impact.templateIds.length}개${impact.templateIds.length ? `: ${impact.templateIds.join(', ')}` : ''}`);
  lines.push(`- SSOT 참조 ${impact.ssotReferencePaths.length}곳${impact.ssotReferencePaths.length ? `: ${impact.ssotReferencePaths.slice(0, 8).join(', ')}${impact.ssotReferencePaths.length > 8 ? ', …' : ''}` : ''}`);
  lines.push(impact.safe
    ? '✅ 이름 변경 가능: SSOT에서 바꾸고 manifest·instructions를 재생성하세요'
    : '⛔ 이름 변경 불가: 위 문제를 먼저 해결하세요');
  return lines;
}
