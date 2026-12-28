// Conversational design simulator.
//
// The end goal is: user talks, AI emits a composition plan, the system
// validates it against the manifest, auto-fixes only safe/unambiguous
// mistakes, and only then generates code (and reports Figma readiness).
// This simulator runs that pipeline over scripted turns so the whole
// loop is regression-tested end to end without a live model or Figma.
// A turn that still fails after auto-fix stops the conversation: the
// structured errors are what the AI would receive to resubmit, and no
// code is generated from an invalid plan.

import {
  planCompositionAssembly,
  validateCompositionRequest,
  type CompositionIssue,
  type CompositionPlan,
} from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from './atomManifest';
import { fixCompositionPlan, type PlanFix } from './planFix';
import { planToReactCode } from './planCodegen';

export interface ConversationTurnInput {
  /** What the user asked for, in their words. */
  prompt: string;
  /** The plan the AI emitted for this turn (unvalidated). */
  plan: unknown;
}

export interface ConversationTurnResult {
  prompt: string;
  /** Validation of the plan exactly as the AI emitted it. */
  initialErrors: CompositionIssue[];
  /** Safe auto-fixes applied (empty when the plan was already valid). */
  fixes: PlanFix[];
  /** Errors remaining after auto-fix; non-empty stops the conversation. */
  remainingErrors: CompositionIssue[];
  ok: boolean;
  /** Validated plan, null when the turn failed. */
  plan: CompositionPlan | null;
  /** Generated React code, null when the turn failed. */
  code: string | null;
  /** Figma assembly readiness against the synced component ids. */
  figma: { ready: boolean; contentComplete: boolean; unappliedContentProps: { path: string; componentId: string; prop: string; value: string | number | boolean }[]; attemptedContentProps: { path: string; componentId: string; prop: string; value: string | number | boolean }[]; unappliedLayoutProps: { path: string; componentId: string; prop: string; value: string }[]; unappliedDesignProps: { path: string; componentId: string; prop: string; value: string }[]; missingComponentIds: string[]; nodeCount: number } | null;
}

export interface ConversationResult {
  ok: boolean;
  turns: ConversationTurnResult[];
  /** Index of the turn that stopped the conversation, null when all passed. */
  stoppedAt: number | null;
}

export function simulateConversation(
  turns: ConversationTurnInput[],
  manifest: AtomManifest,
  options: { syncedComponentIds?: string[] } = {}
): ConversationResult {
  const synced = (options.syncedComponentIds ?? []).map((id) => ({
    nodeId: `synced:${id}`,
    name: id,
    manifestId: id,
    isComponentSet: true,
  }));
  const results: ConversationTurnResult[] = [];
  for (const [index, turn] of turns.entries()) {
    const initial = validateCompositionRequest(turn.plan, manifest);
    let plan = initial.plan;
    let fixes: PlanFix[] = [];
    let remainingErrors = initial.report.errors;
    if (!initial.report.ok || !plan) {
      const fixed = fixCompositionPlan(turn.plan, manifest);
      fixes = fixed.fixes;
      remainingErrors = fixed.report.errors;
      plan = fixed.ok ? (fixed.fixed as CompositionPlan) : null;
      // Re-validate the fixed plan so codegen only sees a validated plan.
      if (plan) {
        const revalidated = validateCompositionRequest(plan, manifest);
        plan = revalidated.report.ok ? revalidated.plan : null;
        remainingErrors = revalidated.report.errors;
      }
    }
    if (!plan) {
      results.push({
        prompt: turn.prompt,
        initialErrors: initial.report.errors,
        fixes,
        remainingErrors,
        ok: false,
        plan: null,
        code: null,
        figma: null,
      });
      return { ok: false, turns: results, stoppedAt: index };
    }
    const assembly = planCompositionAssembly(plan, manifest as never, synced);
    results.push({
      prompt: turn.prompt,
      initialErrors: initial.report.errors,
      fixes,
      remainingErrors: [],
      ok: true,
      plan,
      code: planToReactCode(plan, manifest),
      figma: {
        ready: assembly.ready,
        contentComplete: assembly.contentComplete,
        unappliedContentProps: assembly.unappliedContentProps,
        attemptedContentProps: assembly.attemptedContentProps,
        unappliedLayoutProps: assembly.unappliedLayoutProps,
        unappliedDesignProps: assembly.unappliedDesignProps,
        missingComponentIds: assembly.missingComponentIds,
        nodeCount: assembly.steps.length,
      },
    });
  }
  return { ok: true, turns: results, stoppedAt: null };
}

/** Human-readable transcript lines for docs/CLI display. */
export function formatConversationLines(result: ConversationResult): string[] {
  const lines: string[] = [];
  result.turns.forEach((turn, i) => {
    lines.push(`[${i + 1}] 사용자: ${turn.prompt}`);
    if (turn.initialErrors.length > 0) {
      lines.push(`    검증 오류 ${turn.initialErrors.length}건 → 자동 수정 ${turn.fixes.length}건`);
    }
    if (turn.ok) {
      lines.push(
        `    ✅ 코드 생성 완료 · Figma ${turn.figma?.ready ? (turn.figma.contentComplete ? '조립 준비 완료' : `컴포넌트 준비 완료 · 수동 입력 내용 ${turn.figma.unappliedContentProps.length}건 · 자동 적용 시도 ${turn.figma.attemptedContentProps.length}건(레이어·variant 일치 시) · 수동 조정 레이아웃 ${turn.figma.unappliedLayoutProps.length}건 · 미적용 디자인 축 ${turn.figma.unappliedDesignProps.length}건`) : `동기화 필요: ${turn.figma?.missingComponentIds.join(', ')}`}`
      );
    } else {
      lines.push(`    ❌ 중단 · 남은 오류 ${turn.remainingErrors.length}건 (AI 재제출 필요)`);
      for (const e of turn.remainingErrors) lines.push(`       - [${e.code}] ${e.path}: ${e.message}`);
    }
  });
  return lines;
}
