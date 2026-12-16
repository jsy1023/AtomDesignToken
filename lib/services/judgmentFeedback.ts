// Judgment feedback loop core.
//
// Validation answers pass/fail; it does not learn. When a human approves
// or rejects a generated plan/design, the *reason* is the signal that
// should flow back into the rules (instructions, templates, component
// defaults). This pure core records those judgments, aggregates them,
// and turns repeated rejection reasons into concrete rule-improvement
// proposals. It never edits rules by itself: proposals are for a human
// (or a later, reviewed cycle) to apply.

export type JudgmentDecision = 'approve' | 'reject';

export interface Judgment {
  /** Stable id of the judged artifact (plan/template/screen name). */
  subject: string;
  decision: JudgmentDecision;
  /** Reason tags, e.g. 'spacing-too-tight', 'wrong-variant'. */
  reasons?: string[];
  /** Component ids involved in the judged design. */
  components?: string[];
  /** Token ids involved in the judged design. */
  tokens?: string[];
  /** Validation error codes present when judged (if any). */
  errorCodes?: string[];
  /** Free-form note, kept verbatim for the human reviewer. */
  note?: string;
}

export interface JudgmentProposal {
  kind: 'rule' | 'template' | 'component' | 'token' | 'validation';
  /** What the proposal is about (reason tag, component id, ...). */
  target: string;
  /** Rejections backing this proposal. */
  evidence: number;
  /** Human-readable suggested action. */
  action: string;
}

export interface JudgmentReport {
  total: number;
  approved: number;
  rejected: number;
  approvalRate: number;
  /** reason tag -> rejection count, descending */
  rejectionReasons: Array<{ reason: string; count: number }>;
  /** component id -> {approved, rejected} */
  byComponent: Record<string, { approved: number; rejected: number }>;
  /** token id -> rejection count */
  rejectedTokens: Array<{ token: string; count: number }>;
  /** error code -> count across judgments (approved despite / rejected with) */
  errorCodes: Array<{ code: string; approved: number; rejected: number }>;
  proposals: JudgmentProposal[];
}

const DEFAULT_THRESHOLD = 2;

function countBy<T extends string>(items: T[]): Array<{ key: T; count: number }> {
  const counts = new Map<T, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

/**
 * Aggregate human judgments into a report with rule-improvement
 * proposals. A proposal is emitted when the same rejection signal
 * repeats at least `threshold` times, so one-off taste does not churn
 * the rules.
 */
export function summarizeJudgments(
  judgments: Judgment[],
  options: { threshold?: number } = {}
): JudgmentReport {
  const threshold = Math.max(1, options.threshold ?? DEFAULT_THRESHOLD);
  const approved = judgments.filter((j) => j.decision === 'approve');
  const rejected = judgments.filter((j) => j.decision === 'reject');

  const rejectionReasons = countBy(rejected.flatMap((j) => j.reasons ?? [])).map(
    ({ key, count }) => ({ reason: key, count })
  );
  const rejectedTokens = countBy(rejected.flatMap((j) => j.tokens ?? [])).map(
    ({ key, count }) => ({ token: key, count })
  );

  const byComponent: JudgmentReport['byComponent'] = {};
  for (const j of judgments) {
    for (const id of j.components ?? []) {
      const entry = (byComponent[id] ??= { approved: 0, rejected: 0 });
      entry[j.decision === 'approve' ? 'approved' : 'rejected'] += 1;
    }
  }

  const errorMap = new Map<string, { approved: number; rejected: number }>();
  for (const j of judgments) {
    for (const code of j.errorCodes ?? []) {
      const entry = errorMap.get(code) ?? { approved: 0, rejected: 0 };
      entry[j.decision === 'approve' ? 'approved' : 'rejected'] += 1;
      errorMap.set(code, entry);
    }
  }
  const errorCodes = [...errorMap.entries()]
    .map(([code, counts]) => ({ code, ...counts }))
    .sort((a, b) => b.rejected - a.rejected || a.code.localeCompare(b.code));

  const proposals: JudgmentProposal[] = [];
  for (const { reason, count } of rejectionReasons) {
    if (count >= threshold) {
      proposals.push({
        kind: 'rule',
        target: reason,
        evidence: count,
        action: `반려 사유 "${reason}"가 ${count}회 반복됨 — AI 지시문/템플릿 규칙에 명시해 생성 단계에서 예방할 것`,
      });
    }
  }
  for (const [id, counts] of Object.entries(byComponent).sort()) {
    if (counts.rejected >= threshold && counts.rejected > counts.approved) {
      proposals.push({
        kind: 'component',
        target: id,
        evidence: counts.rejected,
        action: `컴포넌트 "${id}" 반려 ${counts.rejected}회 > 승인 ${counts.approved}회 — 기본 variant/토큰 바인딩 재검토`,
      });
    }
  }
  for (const { token, count } of rejectedTokens) {
    if (count >= threshold) {
      proposals.push({
        kind: 'token',
        target: token,
        evidence: count,
        action: `토큰 "${token}"가 반려된 디자인에 ${count}회 등장 — 값/용도 재검토`,
      });
    }
  }
  for (const { code, approved: okCount, rejected: badCount } of errorCodes) {
    // Humans keep approving despite this validation error: the rule may
    // be too strict. Humans keep rejecting with it: generation guidance
    // is missing.
    if (okCount >= threshold && okCount > badCount) {
      proposals.push({
        kind: 'validation',
        target: code,
        evidence: okCount,
        action: `검증 오류 "${code}"가 있어도 ${okCount}회 승인됨 — 규칙 완화 또는 자동 수정 후보 검토`,
      });
    } else if (badCount >= threshold && badCount > okCount) {
      proposals.push({
        kind: 'validation',
        target: code,
        evidence: badCount,
        action: `검증 오류 "${code}"와 함께 ${badCount}회 반려됨 — AI 지시문에 예방 규칙 추가`,
      });
    }
  }
  proposals.sort((a, b) => b.evidence - a.evidence || a.target.localeCompare(b.target));

  return {
    total: judgments.length,
    approved: approved.length,
    rejected: rejected.length,
    approvalRate: judgments.length === 0 ? 0 : approved.length / judgments.length,
    rejectionReasons,
    byComponent,
    rejectedTokens,
    errorCodes,
    proposals,
  };
}

/** Validate untrusted JSON (CLI file input) into judgments. */
export function parseJudgments(input: unknown): { judgments: Judgment[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(input)) {
    return { judgments: [], errors: ['판정 파일은 JSON 배열이어야 합니다'] };
  }
  const judgments: Judgment[] = [];
  input.forEach((raw, i) => {
    const j = raw as Partial<Judgment> | null;
    if (!j || typeof j !== 'object' || typeof j.subject !== 'string' || !j.subject) {
      errors.push(`[${i}] subject(문자열)가 필요합니다`);
      return;
    }
    if (j.decision !== 'approve' && j.decision !== 'reject') {
      errors.push(`[${i}] decision은 approve|reject 여야 합니다`);
      return;
    }
    const strings = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined;
    judgments.push({
      subject: j.subject,
      decision: j.decision,
      reasons: strings(j.reasons),
      components: strings(j.components),
      tokens: strings(j.tokens),
      errorCodes: strings(j.errorCodes),
      note: typeof j.note === 'string' ? j.note : undefined,
    });
  });
  return { judgments, errors };
}

export function formatJudgmentLines(report: JudgmentReport): string[] {
  const pct = Math.round(report.approvalRate * 100);
  const lines = [
    `🧭 판정 피드백 · 전체 ${report.total}건 · 승인 ${report.approved} · 반려 ${report.rejected} (승인율 ${pct}%)`,
  ];
  if (report.rejectionReasons.length > 0) {
    lines.push('반려 사유:');
    for (const { reason, count } of report.rejectionReasons) lines.push(`  - ${reason}: ${count}회`);
  }
  if (report.proposals.length > 0) {
    lines.push('규칙 개선 제안 (반복 신호 기반, 자동 적용 안 함):');
    for (const p of report.proposals) lines.push(`  - [${p.kind}] ${p.action}`);
  } else {
    lines.push('규칙 개선 제안 없음 (반복되는 반려 신호가 임계값 미만)');
  }
  return lines;
}
