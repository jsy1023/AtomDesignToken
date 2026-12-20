// Token usage audit: which manifest tokens are bound by components or
// referenced by templates, and which are unused (candidates for review,
// never auto-deleted). Pure over the manifest so CLI/studio/tests share it.

import type { AtomManifest } from './atomManifest';

export interface TokenAudit {
  totalTokens: number;
  usedTokens: string[];
  unusedTokens: string[];
  /** token id -> component ids binding it */
  componentBindings: Record<string, string[]>;
  /** component id -> token ids it binds */
  tokensByComponent: Record<string, string[]>;
  templateTokens: string[];
}

export function auditTokenUsage(manifest: AtomManifest): TokenAudit {
  const componentBindings: Record<string, string[]> = {};
  const tokensByComponent: Record<string, string[]> = {};
  for (const component of manifest.components) {
    const refs = [...(component.tokenRefs ?? [])].sort();
    tokensByComponent[component.id] = refs;
    for (const ref of refs) {
      (componentBindings[ref] ??= []).push(component.id);
    }
  }
  const templateTokens = new Set<string>();
  for (const template of manifest.templates as Array<{ tokenRefs?: string[] }>) {
    for (const ref of template.tokenRefs ?? []) templateTokens.add(ref);
  }
  const used = new Set([...Object.keys(componentBindings), ...templateTokens]);
  const ids = manifest.tokens.ids;
  return {
    totalTokens: ids.length,
    usedTokens: ids.filter((id) => used.has(id)),
    unusedTokens: ids.filter((id) => !used.has(id)),
    componentBindings,
    tokensByComponent,
    templateTokens: [...templateTokens].sort(),
  };
}

export function formatTokenAuditLines(audit: TokenAudit): string[] {
  const lines = [
    `🎨 토큰 감사 (manifest 바인딩 기준) · 전체 ${audit.totalTokens}개 · 바인딩 사용 ${audit.usedTokens.length}개 · 바인딩 없음 ${audit.unusedTokens.length}개`,
    '바인딩 없음 ≠ 삭제 가능: 소스 직접 참조·스케일 기반 단계는 `atomsystem tokens --cleanup` 교차 확인 참조',
  ];
  if (audit.unusedTokens.length > 0) {
    lines.push('바인딩 없는 토큰 (삭제 후보가 아니라 검토 대상):');
    for (const id of audit.unusedTokens) lines.push(`  - ${id}`);
  }
  lines.push('컴포넌트별 바인딩 수:');
  for (const [id, refs] of Object.entries(audit.tokensByComponent).sort()) {
    lines.push(`  ${id}: ${refs.length}`);
  }
  return lines;
}
