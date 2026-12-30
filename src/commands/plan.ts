import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { formatCompositionReportLines, parseCompositionPlanJson, planCompositionAssembly, validateCompositionRequest } from '../../packages/figma-plugin/src/compositionPlan';
import { AT_ALIAS_FIX, atAliasStatus, formatMissingComponentWarnings, PLAN_CODE_FORMATS, planToCode, type PlanCodeFormat } from '../../lib/services/planCodegen';
import { fixCompositionPlan, formatPlanFixLines } from '../../lib/services/planFix';
import { diffCompositionPlans, formatPlanDiffLines } from '../../lib/services/planDiff';
import { auditSlopPlan, formatSlopFindings, isHomepagePlan } from '../../lib/services/slopAudit';
import { resolveComponentAlias } from '../../packages/figma-plugin/src/componentAliases';
import { validateAtomManifest } from '../../packages/figma-plugin/src/manifestSync';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { args, command, isStdoutOut, writeOutTarget } from './context';
import { malformedSsotForOwnManifest, reconcileInstalledFromDisk, specErrorsForOwnManifest, unresolvedSsotForOwnManifest } from './manifestFile';
import { formatSsotReferenceIssueLines, hasSsotReferenceIssues, ssotReferenceIssuesMessage } from '../../lib/services/tokenReferenceAudit';
import { malformedSsotMessage } from '../../lib/services/studioRegistryServer';
import { decodeAuthoredText, parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';

/**
 * `atomsystem plan --check <file> [--json] [--manifest=<path>]`
 *
 * Validates a composition-plan JSON file against atom.manifest.json using
 * the same pure core as the Figma plugin and studio, so an AI (or CI) can
 * check a design request before it ever reaches Figma. Exit codes:
 * 0 = valid, 1 = validation errors, 2 = usage / unreadable input.
 */
export function handlePlan() {
  const json = args.includes('--json');
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  // A bare '-' reads the plan JSON from stdin, so an AI/CI can pipe a
  // generated plan straight in (`... | atomsystem plan --check -`)
  // instead of writing a temp file first.
  const isPlanArg = (a: string) => a === '-' || !a.startsWith('-');
  const file = args.slice(1).find(isPlanArg);
  let stdinText: string | null = null;
  const readStdin = (): string => {
    if (stdinText === null) {
      if (process.stdin.isTTY) throw new Error('stdin이 터미널입니다 — plan JSON을 파이프로 전달하세요 (예: cat plan.json | npx atomsystem plan --check -)');
      stdinText = decodeAuthoredText(fs.readFileSync(0));
    }
    return stdinText;
  };
  const fail = (code: string, message: string, suggestion?: string, exitCode = 2) => {
    if (json) {
      console.log(JSON.stringify({ ok: false, errors: [{ path: 'request', code, message, suggestion }] }, null, 2));
    } else {
      console.error(`\n❌ [${code}] ${message}`);
      if (suggestion) console.error(`  ↳ 제안: ${suggestion}`);
      console.error('');
    }
    process.exitCode = exitCode;
  };
  if ((!args.includes('--check') && !args.includes('--code') && !args.includes('--figma') && !args.includes('--fix') && !args.includes('--diff')) || !file) {
    fail('usage', '사용법: npx atomsystem plan --check|--code|--figma|--fix <plan.json> | --diff <a.json> <b.json> [--json] [--homepage] [--format=react|html|vue] [--synced=id1,id2] [--out=<path>] [--manifest=<path>]');
    return;
  }
  if (args.includes('--fix') && json && args.some((a) => a === '--out=-')) {
    // stdout cannot carry both the fixed plan and the --json report;
    // mixing them would break whichever side parses the pipe.
    fail('usage', '--out=- (stdout) 와 --json은 함께 쓸 수 없습니다 — 고정된 plan만 받으려면 --json을 빼고, 리포트가 필요하면 --out=<path>를 지정하세요');
    return;
  }
  if (args.includes('--fix') && file === '-' && !args.some((a) => a.startsWith('--out='))) {
    // stdin cannot be rewritten in place; without --out the fixed plan
    // would have nowhere to go.
    fail('usage', 'stdin(-)으로 받은 plan은 제자리에 다시 쓸 수 없습니다 — --out=<path>로 저장 위치를 지정하세요');
    return;
  }
  if (args.includes('--diff')) {
    const files = args.slice(1).filter(isPlanArg);
    if (files.filter((f) => f === '-').length > 1) {
      fail('usage', '--diff에서 stdin(-)은 한쪽에만 쓸 수 있습니다: npx atomsystem plan --diff - <b.json>');
      return;
    }
    if (files.length !== 2) {
      fail('usage', '사용법: npx atomsystem plan --diff <a.json> <b.json> [--json]');
      return;
    }
    const readPlan = (f: string) => {
      const parsedPlan = parseCompositionPlanJson(f === '-' ? readStdin() : fs.readFileSync(path.resolve(process.cwd(), f)));
      if (parsedPlan.error) throw new Error(parsedPlan.error.message);
      return parsedPlan.request;
    };
    try {
      const entries = diffCompositionPlans(readPlan(files[0]), readPlan(files[1]));
      if (json) console.log(JSON.stringify({ ok: entries.length === 0, diff: entries }, null, 2));
      else { console.log(''); formatPlanDiffLines(entries).forEach((line) => console.log(line)); console.log(''); }
      if (entries.length > 0) process.exitCode = 1;
    } catch (e) {
      fail('plan-diff-failed', `plan diff 실패: ${e instanceof Error ? e.message : String(e)}`);
    }
    return;
  }
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  // Own manifest + malformed SSOT = stale registry: --check/--code/
  // --figma passed and --fix rewrote the plan against token ids the
  // SSOT no longer defines. --diff returns above (no manifest read).
  const malformedFiles = malformedSsotForOwnManifest(cwd, manifestPath);
  if (malformedFiles.length > 0) {
    fail('malformed-ssot', malformedSsotMessage(malformedFiles), 'tokens/tokens.json을 고친 뒤 npx atomsystem manifest 로 재생성하세요');
    return;
  }
  // Same own-manifest contract for unresolved references: the stored
  // manifest still lists --atom-color-primary, so --check passed and
  // --code/--figma assembled a screen around a token whose SSOT alias
  // ({palette.color.blue.999}) resolves to nothing, while check/doctor/
  // contrast refused the same SSOT. --fix rewrites the plan, so it keeps
  // the write-refusal exit 2; the read-only modes fail validation (1).
  const referenceIssues = unresolvedSsotForOwnManifest(cwd, manifestPath);
  if (hasSsotReferenceIssues(referenceIssues)) {
    const lines = formatSsotReferenceIssueLines(referenceIssues).slice(0, 3).join('; ');
    fail(
      'unresolved-token-reference',
      `${ssotReferenceIssuesMessage(referenceIssues)} — ${lines}. Plan was not checked or assembled against a manifest derived from a refused SSOT.`,
      referenceIssues.divergence.length > 0 && referenceIssues.unresolved.length === 0 && !referenceIssues.unknownActiveTheme
        ? '위 안내대로 프리셋 바인딩을 맞추거나 theme --set으로 되돌린 뒤 다시 실행하세요'
        : 'tokens/tokens.json의 참조를 고친 뒤 npx atomsystem manifest 로 재생성하세요',
      args.includes('--fix') ? 2 : 1,
    );
    return;
  }
  // Same own-manifest contract for invalid component specs: sync
  // registers a broken custom component file and check/doctor fail on
  // it, but plan read the stored manifest alone, passed, and generated
  // an import that cannot build. --fix keeps the write-refusal exit 2.
  const specErrors = specErrorsForOwnManifest(cwd, manifestPath);
  if (specErrors.length > 0) {
    const lines = specErrors.flatMap((e) => e.errors.map((err) => `${e.file}: ${err}`)).slice(0, 3).join('; ');
    fail(
      'invalid-component-spec',
      `무효한 컴포넌트 스펙 ${specErrors.length}건 — ${lines}. Plan was not checked or assembled against a registry check/doctor refuse.`,
      '위 파일을 고치거나 제거한 뒤 npx atomsystem sync 로 재생성하세요',
      args.includes('--fix') ? 2 : 1,
    );
    return;
  }
  let manifest: unknown;
  try {
    manifest = parseJsonStrict(fs.readFileSync(manifestPath));
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    fail('manifest-not-found', message.includes('중복된 JSON 키')
      ? `manifest가 모호합니다: ${message}`
      : `manifest를 읽을 수 없습니다: ${manifestPath}`, 'npx atomsystem manifest 로 먼저 생성하세요');
    return;
  }
  let text: string;
  try {
    text = file === '-' ? readStdin() : decodeAuthoredText(fs.readFileSync(path.resolve(cwd, file)));
  } catch (e) {
    fail('plan-not-found', file === '-' ? `stdin에서 plan을 읽을 수 없습니다: ${e instanceof Error ? e.message : String(e)}` : `plan 파일을 읽을 수 없습니다: ${file}`);
    return;
  }
  const parsed = parseCompositionPlanJson(text);
  if (parsed.error) {
    if (json) console.log(JSON.stringify({ ok: false, errors: [parsed.error] }, null, 2));
    else console.error(`\n❌ [${parsed.error.code}] ${parsed.error.path}: ${parsed.error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (args.includes('--fix')) {
    // Auto-fix: safe mappings + unique did-you-mean corrections only;
    // writes the fixed plan (in place, or --out=<path>). Exit 0 when the
    // fixed plan validates, 1 when errors remain, 2 on usage/IO.
    // A shape-wrong/stale manifest must stop here like --check's
    // invalid-manifest: fixing against an unvalidated registry crashed
    // on {"components":"x"} and rewrote the plan file even when no fix
    // could be trusted. Nothing is written.
    const manifestCheck = validateAtomManifest(manifest);
    if (!manifestCheck.ok) {
      const errors = manifestCheck.errors.map((message) => ({ path: 'manifest', code: 'invalid-manifest', message }));
      if (json) {
        console.log(JSON.stringify({ ok: false, errors }, null, 2));
      } else {
        console.error('\n❌ manifest가 유효하지 않아 plan을 고치지 않았습니다:');
        errors.forEach((e) => console.error(`  - [${e.code}] ${e.path}: ${e.message}`));
        console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
      }
      process.exitCode = 1;
      return;
    }
    const outArg = args.find((a) => a.startsWith('--out='));
    const result = fixCompositionPlan(parsed.request, manifest as AtomManifest);
    const outValue = outArg ? outArg.slice('--out='.length) : file;
    const stdoutOut = isStdoutOut(outValue);
    const outPath = stdoutOut ? '-' : path.resolve(cwd, outValue);
    const writeError = writeOutTarget(cwd, outValue, JSON.stringify(result.fixed, null, 2) + '\n');
    if (writeError) {
      fail('plan-write-failed', `고정된 plan을 쓸 수 없습니다: ${writeError}`);
      return;
    }
    if (json) {
      console.log(JSON.stringify({ ok: result.ok, fixes: result.fixes, errors: result.report.errors, out: outPath, plan: result.fixed }, null, 2));
    } else if (stdoutOut) {
      // stdout carries only the fixed plan (pipeable into plan --check -);
      // the human summary goes to stderr.
      formatPlanFixLines(result, outPath).forEach((line) => console.error(line));
    } else {
      console.log('');
      formatPlanFixLines(result, outPath).forEach((line) => console.log(line));
      console.log('');
    }
    if (!result.ok) process.exitCode = 1;
    return;
  }
  const { plan, report } = validateCompositionRequest(parsed.request, manifest);
  // --figma/--code on an invalid plan printed the human report to
  // stderr only, so --json left stdout empty while --check emits the
  // structured report there. Emit the same report object; the human
  // lines stay on stderr either way.
  const reportInvalidPlan = () => {
    if (json) console.log(JSON.stringify(report, null, 2));
    formatCompositionReportLines(report).forEach((line) => console.error(line));
    process.exitCode = 1;
  };
  if (args.includes('--figma')) {
    // Dry-run Figma assembly: which nodes instantiate, which components
    // still need syncing. --synced lists manifest ids already in Figma.
    if (!report.ok || !plan) {
      reportInvalidPlan();
      return;
    }
    const syncedArg = args.find((a) => a.startsWith('--synced='));
    // --synced takes component ids, so resolve them like add/MCP do
    // (trim, case-fold, alias: "Container, dialog" means container+modal)
    // against the manifest registry — custom components included. An
    // unregistered id used to be silently dropped, so a typo reported
    // the component as merely unsynced with exit 0.
    const registeredIds = ((manifest as AtomManifest).components ?? []).map((c) => c.id);
    const synced: string[] = [];
    for (const raw of syncedArg ? syncedArg.slice('--synced='.length).split(',') : []) {
      if (!raw.trim()) continue;
      const id = resolveComponentAlias(raw, registeredIds);
      if (!id) {
        const near = nearestName(raw.trim().toLowerCase(), registeredIds);
        fail('usage', `--synced에 등록되지 않은 컴포넌트 id입니다: "${raw.trim()}"${near ? ` — "${near}"를 뜻하나요?` : ''}`, '--synced=id1,id2 (manifest 컴포넌트 id)');
        return;
      }
      if (!synced.includes(id)) synced.push(id);
    }
    const existing = synced.map((id) => ({ nodeId: `synced:${id}`, name: id, manifestId: id, isComponentSet: true }));
    const assembly = planCompositionAssembly(plan, manifest as never, existing);
    // Not-ready (components still unsynced) is a gate failure like
    // release --check / plan --diff: exit 1 + ok:false. Reporting
    // ok:true/exit 0 let a script gating Figma handoff on the exit
    // code pass an assembly that cannot instantiate anything.
    // Ready-but-manual-input stays exit 0 with contentComplete:false.
    if (!assembly.ready) process.exitCode = 1;
    if (json) {
      console.log(JSON.stringify({ ok: assembly.ready, ready: assembly.ready, contentComplete: assembly.contentComplete, unappliedContentProps: assembly.unappliedContentProps, attemptedContentProps: assembly.attemptedContentProps, unappliedLayoutProps: assembly.unappliedLayoutProps, unappliedDesignProps: assembly.unappliedDesignProps, codeOnlyContentProps: assembly.codeOnlyContentProps, missingComponentIds: assembly.missingComponentIds, steps: assembly.steps }, null, 2));
    } else {
      console.log(`\n🧩 Figma 조립 dry-run · 노드 ${assembly.steps.length}개 · ${assembly.ready ? (assembly.contentComplete ? '조립 준비 완료' : `컴포넌트 준비 완료 · 수동 입력 내용 ${assembly.unappliedContentProps.length}건 · 자동 적용 시도 ${assembly.attemptedContentProps.length}건(레이어·variant 일치 시) · 수동 조정 레이아웃 ${assembly.unappliedLayoutProps.length}건 · 미적용 디자인 축 ${assembly.unappliedDesignProps.length}건`) : '동기화 필요'}`);
      for (const step of assembly.steps) {
        const content = Object.entries(step.contentProps).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');
        console.log(`  ${step.action === 'instantiate' ? '✓' : '✗'} ${step.path} ${step.figmaName}${step.variant ? ` variant=${step.variant}` : ''}${step.type ? ` type=${step.type}` : ''}${content ? ` content: ${content}` : ''}${Object.keys(step.layout).length ? ` layout: ${Object.entries(step.layout).map(([k, v]) => `${k}=${v}`).join(' ')}` : ''}`);
      }
      if (assembly.missingComponentIds.length > 0) {
        console.log(`⚠️ 먼저 동기화할 컴포넌트: ${assembly.missingComponentIds.join(', ')}`);
      }
      if (assembly.codeOnlyContentProps.length > 0) {
        console.log(`ℹ️ 코드 전용 prop ${assembly.codeOnlyContentProps.length}건(name·buttonType 등)은 Figma 입력 대상이 아니며 plan/생성 코드에만 남습니다`);
      }
      for (const u of assembly.attemptedContentProps) {
        console.log(`ℹ️ 자동 적용 시도: ${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)} — 라벨 레이어 수나 상태 variant가 일치하면 Figma 인스턴스에 자동 적용되고, 불일치하면 수동 입력이 필요합니다`);
      }
      for (const u of assembly.unappliedContentProps) {
        console.log(`⚠️ 수동 입력 필요: ${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)} — Figma 인스턴스에 자동 적용되지 않습니다`);
      }
      for (const u of assembly.unappliedDesignProps) {
        console.log(`⚠️ 디자인 축 미적용: ${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)} — 동기화된 variant 세트에 해당 축이 없어 다른 variant로 조립됩니다`);
      }
      for (const u of assembly.unappliedLayoutProps) {
        console.log(`⚠️ 수동 조정 필요: ${u.path} (${u.componentId}) layout.${u.prop}=${JSON.stringify(u.value)} — 자식 없는 노드의 레이아웃은 Figma 인스턴스에 자동 적용되지 않습니다`);
      }
      console.log('');
    }
    return;
  }
  if (args.includes('--code')) {
    if (!report.ok || !plan) {
      reportInvalidPlan();
      return;
    }
    const formatArg = args.find((a) => a.startsWith('--format='))?.slice('--format='.length) ?? 'react';
    if (!PLAN_CODE_FORMATS.includes(formatArg as PlanCodeFormat)) {
      fail('usage', `--format은 ${PLAN_CODE_FORMATS.join('|')} 중 하나여야 합니다: ${formatArg}`);
      return;
    }
    const format = formatArg as PlanCodeFormat;
    // stderr keeps stdout pipeable as pure code; without this the first
    // signal is a module-not-found compile error with no fix command.
    // --json wraps the code as {ok, format, code, warnings} instead,
    // same contract as schema --prompt --json / release --migration
    // --json, so an agent appending --json uniformly still gets one
    // parseable object (warnings stay on stderr either way).
    const warnings: string[] = [];
    // Installed warnings (stderr + generated header) must reflect the
    // files on disk, not the manifest's generation-time flag: a deleted
    // component used to generate an import of a missing file silently.
    const codeManifest = reconcileInstalledFromDisk(manifest as AtomManifest, cwd, manifestPath);
    if (format === 'react') {
      warnings.push(...formatMissingComponentWarnings(plan, codeManifest, 'ko'));
    }
    // Generated imports are '@/components/ui/*', but init creates no
    // tsconfig alias and a src/ layout maps @ elsewhere; warn with the
    // exact fix instead of leaving a bare TS2307 at compile time.
    const configFile = ['tsconfig.json', 'jsconfig.json']
      .map((name) => path.join(process.cwd(), name))
      .find((candidate) => fs.existsSync(candidate));
    const aliasStatus = atAliasStatus(configFile ? decodeAuthoredText(fs.readFileSync(configFile)) : null);
    if (format === 'react' && aliasStatus !== 'ok') {
      warnings.push(`⚠️ 생성 코드의 '@/components/ui/*' import가 이 프로젝트에서 해석되지 않습니다 (${aliasStatus === 'missing' ? 'tsconfig에 @/* 경로 없음' : '@/*가 프로젝트 루트가 아닌 곳을 가리킴'}; 컴포넌트는 components/ui에 설치됩니다). tsconfig.json에 추가하세요: ${AT_ALIAS_FIX}`);
    }
    warnings.forEach((line) => console.error(line));
    const code = planToCode(plan, codeManifest, format, { aliasStatus });
    if (json) console.log(JSON.stringify({ ok: true, format, code, warnings }, null, 2));
    else console.log(code);
    return;
  }
  // Anti-AI-Slop gate: a structurally valid plan can still be slop
  // (nested cards, monotone 3-card sections, badge spam, cliche copy;
  // landing/homepage plans also need exactly one h1 + a footer).
  // Slop errors fail the check like validation errors; warnings are
  // reported but pass, matching `check slop`. --homepage forces the
  // landmark rules on plans whose id/name do not say landing/homepage.
  const homepage = args.includes('--homepage') || (plan ? isHomepagePlan(plan) : false);
  const slopFindings = report.ok && plan ? auditSlopPlan(plan, { homepage }) : [];
  const slopErrors = slopFindings.filter((f) => f.severity === 'error').length;
  const slopWarnings = slopFindings.length - slopErrors;
  if (json) {
    console.log(JSON.stringify({
      ...report,
      ok: report.ok && slopErrors === 0,
      slop: { homepage, errors: slopErrors, warnings: slopWarnings },
      slopFindings,
    }, null, 2));
  } else {
    console.log('');
    formatCompositionReportLines(report).forEach((line) => console.log(line));
    if (report.ok) formatSlopFindings(slopFindings).forEach((line) => console.log(line));
    console.log('');
  }
  if (!report.ok || slopErrors > 0) process.exitCode = 1;
}
