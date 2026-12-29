// Shared refusal gate for every Figma variables export surface
// (CLI `tokens --export-figma` and the studio Gateway download).
//
// The CLI grew these checks one silent failure at a time — wrong-kind
// values exported as Figma colors, missing/duplicate CSS variables
// silently dropping tokens, dangling aliases exported literally, an
// unknown activeThemeId exporting the semantic base — but the studio
// download called exportFigmaVariables directly, so the same broken
// SSOT the CLI refused downloaded as a clean 200. One gate, both
// surfaces, same order: declaration audits first, because a broken
// `variable` declaration makes its references dangle secondarily and
// the declaration is the diagnosis the user needs.
import { findInvalidTokenValues, formatInvalidTokenValueLines } from './tokenValueAudit';
import {
  findDuplicateTokenVariables,
  findInvalidTokenVariables,
  formatDuplicateTokenVariableLines,
  formatInvalidTokenVariableLines,
} from './tokenVariableAudit';
import {
  findSemanticPresetDivergence,
  findUnknownActiveTheme,
  findUnresolvedTokenReferences,
  formatSemanticPresetDivergenceLines,
  formatUnknownActiveThemeLine,
  formatUnresolvedTokenReferenceLines,
  semanticPresetDivergenceRemedy,
} from './tokenReferenceAudit';

export interface FigmaExportBlocker {
  /** Machine-readable detail key, matching the CLI --json payload. */
  key: 'invalidValues' | 'invalidVariables' | 'duplicateVariables' | 'unresolved' | 'unknownActiveTheme' | 'semanticPresetDivergence';
  summary: string;
  lines: string[];
  details: unknown;
}

/** First export blocker in the SSOT, or null when it may be exported. */
export function findFigmaExportBlocker(ssot: unknown): FigmaExportBlocker | null {
  const invalidValues = findInvalidTokenValues(ssot);
  if (invalidValues.length > 0) {
    return {
      key: 'invalidValues',
      summary: `토큰 타입과 맞지 않는 값 ${invalidValues.length}건 — Figma variables를 내보내지 않았습니다`,
      lines: formatInvalidTokenValueLines(invalidValues),
      details: invalidValues,
    };
  }
  const invalidVariables = findInvalidTokenVariables(ssot);
  if (invalidVariables.length > 0) {
    return {
      key: 'invalidVariables',
      summary: `CSS 변수가 없거나 잘못된 토큰 ${invalidVariables.length}건 — Figma variables를 내보내지 않았습니다`,
      lines: formatInvalidTokenVariableLines(invalidVariables),
      details: invalidVariables,
    };
  }
  const duplicateVariables = findDuplicateTokenVariables(ssot);
  if (duplicateVariables.length > 0) {
    return {
      key: 'duplicateVariables',
      summary: `중복 선언된 CSS 변수 ${duplicateVariables.length}건 — Figma variables를 내보내지 않았습니다`,
      lines: formatDuplicateTokenVariableLines(duplicateVariables),
      details: duplicateVariables,
    };
  }
  const unresolved = findUnresolvedTokenReferences(ssot);
  if (unresolved.length > 0) {
    return {
      key: 'unresolved',
      summary: `해결되지 않는 토큰 참조 ${unresolved.length}건 — Figma variables를 내보내지 않았습니다`,
      lines: formatUnresolvedTokenReferenceLines(unresolved),
      details: unresolved,
    };
  }
  const unknownActiveTheme = findUnknownActiveTheme(ssot);
  if (unknownActiveTheme) {
    return {
      key: 'unknownActiveTheme',
      summary: '활성 테마를 찾을 수 없습니다 — Figma variables를 내보내지 않았습니다',
      lines: [formatUnknownActiveThemeLine(unknownActiveTheme)],
      details: unknownActiveTheme,
    };
  }
  // The export applies the active preset over the semantic values, so
  // a diverged semantic edit would reach Figma as the preset value
  // behind a successful export.
  const divergence = findSemanticPresetDivergence(ssot);
  if (divergence.length > 0) {
    return {
      key: 'semanticPresetDivergence',
      summary: `시맨틱 토큰 편집이 활성 테마에 덮입니다 ${divergence.length}건 — Figma variables를 내보내지 않았습니다`,
      lines: [
        ...formatSemanticPresetDivergenceLines(divergence),
        `↳ ${semanticPresetDivergenceRemedy(divergence[0].activeThemeId)}`,
      ],
      details: divergence,
    };
  }
  return null;
}
