// Judgment feedback loop core.
//
// Validation answers pass/fail; it does not learn. When a human approves
// or rejects a generated plan/design, the *reason* is the signal that
// should flow back into the rules (instructions, templates, component
// defaults). This pure core records those judgments, aggregates them,
// and turns repeated rejection reasons into concrete rule-improvement
// proposals. It never edits rules by itself: proposals are for a human
// (or a later, reviewed cycle) to apply.

import fs from 'fs';
import path from 'path';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { blockedDestinations } from './destinationShape';
import { decodeAuthoredText, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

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
  /** ISO timestamp stamped when appended to the project log. */
  recordedAt?: string;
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

  // Evidence counts judgments, not tag mentions: a duplicated tag inside
  // one judgment must not reach the proposal threshold by itself.
  const unique = (values?: string[]) =>
    [...new Set((values ?? []).map((v) => v.trim()).filter(Boolean))];
  const rejectionReasons = countBy(rejected.flatMap((j) => unique(j.reasons))).map(
    ({ key, count }) => ({ reason: key, count })
  );
  const rejectedTokens = countBy(rejected.flatMap((j) => unique(j.tokens))).map(
    ({ key, count }) => ({ token: key, count })
  );

  const byComponent: JudgmentReport['byComponent'] = {};
  for (const j of judgments) {
    for (const id of unique(j.components)) {
      const entry = (byComponent[id] ??= { approved: 0, rejected: 0 });
      entry[j.decision === 'approve' ? 'approved' : 'rejected'] += 1;
    }
  }

  const errorMap = new Map<string, { approved: number; rejected: number }>();
  for (const j of judgments) {
    for (const code of unique(j.errorCodes)) {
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

const JUDGMENT_KEYS = [
  'subject',
  'decision',
  'reasons',
  'components',
  'tokens',
  'errorCodes',
  'note',
  'recordedAt',
] as const;
const JUDGMENT_TAG_FIELDS = ['reasons', 'components', 'tokens', 'errorCodes'] as const;

/**
 * Validate untrusted JSON (CLI file input, studio/MCP payloads, the
 * project log) into judgments. Unknown keys and mistyped fields are
 * errors, never silently dropped: a hand-written file with `reason`
 * instead of `reasons`, a bare-string `reasons`, or non-string tag
 * entries used to parse cleanly, so repeated rejection signal vanished
 * and the report claimed no proposals with exit 0. Explicit `undefined`
 * (studio/MCP payloads) counts as absent.
 */
export function parseJudgments(input: unknown): { judgments: Judgment[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(input)) {
    return { judgments: [], errors: ['판정 파일은 JSON 배열이어야 합니다'] };
  }
  const judgments: Judgment[] = [];
  input.forEach((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push(`[${i}] 판정은 객체여야 합니다`);
      return;
    }
    const j = raw as Record<string, unknown>;
    const before = errors.length;
    for (const key of Object.keys(j)) {
      if (!(JUDGMENT_KEYS as readonly string[]).includes(key)) {
        const near = nearestName(key, [...JUDGMENT_KEYS]);
        errors.push(
          `[${i}] 알 수 없는 필드 "${key}"${near ? ` — "${near}"를 의도했나요?` : ''} (허용: ${JUDGMENT_KEYS.join(', ')})`
        );
      }
    }
    if (typeof j.subject !== 'string' || !j.subject.trim()) {
      errors.push(`[${i}] subject(비어 있지 않은 문자열)가 필요합니다`);
    }
    if (j.decision !== 'approve' && j.decision !== 'reject') {
      errors.push(`[${i}] decision은 approve|reject 여야 합니다`);
    }
    const tags: Partial<Record<(typeof JUDGMENT_TAG_FIELDS)[number], string[]>> = {};
    for (const field of JUDGMENT_TAG_FIELDS) {
      const value = j[field];
      if (value === undefined) continue;
      if (!Array.isArray(value) || value.some((x) => typeof x !== 'string' || !x.trim())) {
        errors.push(`[${i}] ${field}는 비어 있지 않은 문자열 배열이어야 합니다`);
        continue;
      }
      // Trim before dedupe: " spacing-too-tight " and "spacing-too-tight"
      // are the same signal, but stored raw they counted as two one-off
      // reasons and never reached the proposal threshold (subject/note
      // were already trimmed on the MCP path, tags were not).
      tags[field] = [...new Set((value as string[]).map((x) => x.trim()))];
    }
    for (const field of ['note', 'recordedAt'] as const) {
      if (j[field] !== undefined && typeof j[field] !== 'string') {
        errors.push(`[${i}] ${field}는 문자열이어야 합니다`);
      }
    }
    if (errors.length > before) return;
    judgments.push({
      subject: (j.subject as string).trim(),
      decision: j.decision as JudgmentDecision,
      reasons: tags.reasons,
      components: tags.components,
      tokens: tags.tokens,
      errorCodes: tags.errorCodes,
      note: typeof j.note === 'string' && j.note.trim() ? j.note.trim() : undefined,
      recordedAt: typeof j.recordedAt === 'string' ? j.recordedAt.trim() : undefined,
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

// ---------------------------------------------------------------------------
// Project-local judgment log (.atomsystem/judgments.json).
//
// The MCP tools and the local studio append human approve/reject
// judgments here so the report aggregates real history instead of a
// hand-written file. Writes are confined to the project root: a
// symlinked .atomsystem directory or log file pointing outside the
// project is refused, and a corrupted log is never overwritten —
// history is the signal, losing it silently would break the loop.
// ---------------------------------------------------------------------------

export const JUDGMENT_LOG_RELATIVE_PATH = path.join('.atomsystem', 'judgments.json');

export function judgmentLogPath(root: string): string {
  return path.join(path.resolve(root), JUDGMENT_LOG_RELATIVE_PATH);
}

function assertLogInsideProject(root: string): string {
  const resolvedRoot = path.resolve(root);
  const logPath = judgmentLogPath(resolvedRoot);
  const inside = (base: string, target: string) =>
    target === base || target.startsWith(`${base}${path.sep}`);
  let ancestor = logPath;
  while (!fs.existsSync(ancestor) && ancestor !== resolvedRoot) {
    ancestor = path.dirname(ancestor);
  }
  try {
    const realRoot = fs.realpathSync(resolvedRoot);
    const realAncestor = fs.realpathSync(ancestor);
    if (!inside(realRoot, realAncestor)) {
      throw new Error(
        `판정 로그 경로가 심링크를 통해 프로젝트 밖을 가리킵니다: ${JUDGMENT_LOG_RELATIVE_PATH}`,
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('심링크')) throw err;
    // Root missing/unreadable: the lexical path is already inside.
  }
  return logPath;
}

export interface JudgmentLog {
  path: string;
  exists: boolean;
  judgments: Judgment[];
  errors: string[];
}

export function readJudgmentLog(root: string): JudgmentLog {
  const logPath = assertLogInsideProject(root);
  if (!fs.existsSync(logPath)) {
    return { path: logPath, exists: false, judgments: [], errors: [] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeAuthoredText(fs.readFileSync(logPath)));
  } catch {
    return {
      path: logPath,
      exists: true,
      judgments: [],
      errors: [`판정 로그가 유효한 JSON이 아닙니다: ${JUDGMENT_LOG_RELATIVE_PATH}`],
    };
  }
  const { judgments, errors } = parseJudgments(parsed);
  return { path: logPath, exists: true, judgments, errors };
}

/**
 * Validate and append one judgment to the project log. Throws (writing
 * nothing) on invalid input or a corrupted existing log.
 */
export function appendJudgment(
  root: string,
  input: unknown,
): { path: string; judgment: Judgment; total: number } {
  const { judgments: parsed, errors } = parseJudgments([input]);
  if (errors.length > 0 || parsed.length !== 1) {
    throw new Error(`판정 기록이 유효하지 않습니다: ${errors.join('; ') || '알 수 없는 오류'}`);
  }
  // A regular file at .atomsystem crashed the mkdir below with a raw
  // ENOTDIR/EEXIST stack, and a directory at the log path was misreported
  // as invalid JSON. Name the blocked destination before writing.
  const blocked = blockedDestinations(path.resolve(root), [JUDGMENT_LOG_RELATIVE_PATH]);
  if (blocked.length > 0) {
    throw new Error(`판정 로그를 쓸 수 없습니다; 막힌 목적지: ${blocked.join('; ')}. 아무것도 쓰지 않았습니다.`);
  }
  const log = readJudgmentLog(root);
  if (log.errors.length > 0) {
    throw new Error(
      `기존 판정 로그를 읽을 수 없어 덮어쓰지 않습니다: ${log.errors.join('; ')}`,
    );
  }
  const judgment: Judgment = {
    ...parsed[0],
    recordedAt: parsed[0].recordedAt ?? new Date().toISOString(),
  };
  const next = [...log.judgments, judgment];
  fs.mkdirSync(path.dirname(log.path), { recursive: true });
  // Re-check after mkdir: a pre-planted symlink must not redirect the write.
  assertLogInsideProject(root);
  const tmpPath = `${log.path}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(next, null, 2)}\n`, 'utf-8');
  fs.renameSync(tmpPath, log.path);
  return { path: log.path, judgment, total: next.length };
}
