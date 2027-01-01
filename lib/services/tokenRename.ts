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
  /** False when newId is not a --atom-* token id (rename would break var() refs). */
  newIdValid: boolean;
  /** Component ids binding the old token. */
  componentIds: string[];
  /** Template ids referencing the old token. */
  templateIds: string[];
  /** JSON paths in the SSOT whose string value references the old id. */
  ssotReferencePaths: string[];
  /** Source files referencing the old id outside manifest bindings
   *  (e.g. shipped css/atom-ui.css classes for uninstalled components). */
  sourceReferencePaths: string[];
  /** Safe to rename (old exists, no collision); impact may still be > 0. */
  safe: boolean;
}

/** Token ids are CSS variables: --atom-<kebab-case segments>. */
export const TOKEN_ID_PATTERN = /^--atom-[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Exact reference, not substring: --atom-color-primary-hover contains
 * --atom-color-primary but is a different token, and listing it made
 * the dry-run overstate the rename impact. A var(--atom-…) wrapper or
 * any non-id character around the id still counts as a reference.
 */
function referencesToken(value: string, oldId: string): boolean {
  let from = 0;
  for (;;) {
    const at = value.indexOf(oldId, from);
    if (at < 0) return false;
    const before = at === 0 ? '' : value[at - 1];
    const after = value[at + oldId.length] ?? '';
    if (!/[A-Za-z0-9_-]/.test(before) && !/[A-Za-z0-9_-]/.test(after)) return true;
    from = at + 1;
  }
}

function collectSsotRefs(node: unknown, oldId: string, path: string, out: string[]): void {
  if (typeof node === 'string') {
    if (referencesToken(node, oldId)) out.push(path);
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
  sources: Array<{ path: string; text: string }> = [],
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
  const sourceReferencePaths = sources
    .filter((source) => referencesToken(source.text, oldId))
    .map((source) => source.path)
    .sort();
  const oldExists = ids.has(oldId);
  const newCollides = ids.has(newId);
  const newIdValid = TOKEN_ID_PATTERN.test(newId);
  return {
    oldId,
    newId,
    oldExists,
    newCollides,
    newIdValid,
    componentIds,
    templateIds,
    ssotReferencePaths,
    sourceReferencePaths,
    safe: oldExists && !newCollides && newIdValid && oldId !== newId,
  };
}

export function formatTokenRenameLines(impact: TokenRenameImpact): string[] {
  const lines = [`🔎 토큰 이름 변경 dry-run: ${impact.oldId} → ${impact.newId} (아무것도 바꾸지 않았어요)`];
  if (!impact.oldExists) lines.push(`❌ 기존 토큰이 없어요: ${impact.oldId}`);
  if (impact.newCollides) lines.push(`❌ 새 이름이 이미 존재해요: ${impact.newId}`);
  if (!impact.newIdValid) lines.push(`❌ 새 이름이 토큰 id 형식이 아니에요: ${impact.newId} (예: --atom-color-brand)`);
  if (impact.oldId === impact.newId) lines.push('❌ 기존 이름과 새 이름이 같아요');
  lines.push(`- 영향 컴포넌트 ${impact.componentIds.length}개${impact.componentIds.length ? `: ${impact.componentIds.join(', ')}` : ''}`);
  lines.push(`- 영향 템플릿 ${impact.templateIds.length}개${impact.templateIds.length ? `: ${impact.templateIds.join(', ')}` : ''}`);
  lines.push(`- SSOT 참조 ${impact.ssotReferencePaths.length}곳${impact.ssotReferencePaths.length ? `: ${impact.ssotReferencePaths.slice(0, 8).join(', ')}${impact.ssotReferencePaths.length > 8 ? ', …' : ''}` : ''}`);
  const sourceRefs = impact.sourceReferencePaths ?? [];
  lines.push(`- 소스 참조 ${sourceRefs.length}곳${sourceRefs.length ? `: ${sourceRefs.slice(0, 8).join(', ')}${sourceRefs.length > 8 ? ', …' : ''}` : ''}`);
  lines.push(impact.safe
    ? '✅ 이름 변경 가능: SSOT에서 바꾸고 manifest·instructions를 재생성하세요'
    : '⛔ 이름 변경 불가: 위 문제를 먼저 해결하세요');
  return lines;
}
