import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { formatCompositionReportLines, parseCompositionPlanJson, planCompositionAssembly, validateCompositionRequest } from '../../packages/figma-plugin/src/compositionPlan';
import { AT_ALIAS_FIX, atAliasStatus, formatMissingComponentWarnings, PLAN_CODE_FORMATS, planToCode, type PlanCodeFormat } from '../../lib/services/planCodegen';
import { fixCompositionPlan, formatPlanFixLines } from '../../lib/services/planFix';
import { diffCompositionPlans, formatPlanDiffLines } from '../../lib/services/planDiff';
import { auditSlopPlan, formatSlopFindings, isHomepagePlan } from '../../lib/services/slopAudit';
import { args, command, writeOutFile } from './context';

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
  const file = args.slice(1).find((a) => !a.startsWith('-'));
  const fail = (code: string, message: string, suggestion?: string) => {
    if (json) {
      console.log(JSON.stringify({ ok: false, errors: [{ path: 'request', code, message, suggestion }] }, null, 2));
    } else {
      console.error(`\n❌ [${code}] ${message}`);
      if (suggestion) console.error(`  ↳ 제안: ${suggestion}`);
      console.error('');
    }
    process.exitCode = 2;
  };
  if ((!args.includes('--check') && !args.includes('--code') && !args.includes('--figma') && !args.includes('--fix') && !args.includes('--diff')) || !file) {
    fail('usage', '사용법: npx atomsystem plan --check|--code|--figma|--fix <plan.json> | --diff <a.json> <b.json> [--json] [--homepage] [--format=react|html|vue] [--synced=id1,id2] [--out=<path>] [--manifest=<path>]');
    return;
  }
  if (args.includes('--diff')) {
    const files = args.slice(1).filter((a) => !a.startsWith('-'));
    if (files.length !== 2) {
      fail('usage', '사용법: npx atomsystem plan --diff <a.json> <b.json> [--json]');
      return;
    }
    const readPlan = (f: string) => {
      const parsedPlan = parseCompositionPlanJson(fs.readFileSync(path.resolve(process.cwd(), f), 'utf-8'));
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
  let manifest: unknown;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch {
    fail('manifest-not-found', `manifest를 읽을 수 없습니다: ${manifestPath}`, 'npx atomsystem manifest 로 먼저 생성하세요');
    return;
  }
  let text: string;
  try {
    text = fs.readFileSync(path.resolve(cwd, file), 'utf-8');
  } catch {
    fail('plan-not-found', `plan 파일을 읽을 수 없습니다: ${file}`);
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
    const result = fixCompositionPlan(parsed.request, manifest as AtomManifest);
    const outArg = args.find((a) => a.startsWith('--out='));
    const outPath = outArg ? path.resolve(cwd, outArg.slice('--out='.length)) : path.resolve(cwd, file);
    const writeError = writeOutFile(cwd, outPath, JSON.stringify(result.fixed, null, 2) + '\n');
    if (writeError) {
      fail('plan-write-failed', `고정된 plan을 쓸 수 없습니다: ${writeError}`);
      return;
    }
    if (json) {
      console.log(JSON.stringify({ ok: result.ok, fixes: result.fixes, errors: result.report.errors, out: outPath, plan: result.fixed }, null, 2));
    } else {
      console.log('');
      formatPlanFixLines(result, outPath).forEach((line) => console.log(line));
      console.log('');
    }
    if (!result.ok) process.exitCode = 1;
    return;
  }
  const { plan, report } = validateCompositionRequest(parsed.request, manifest);
  if (args.includes('--figma')) {
    // Dry-run Figma assembly: which nodes instantiate, which components
    // still need syncing. --synced lists manifest ids already in Figma.
    if (!report.ok || !plan) {
      formatCompositionReportLines(report).forEach((line) => console.error(line));
      process.exitCode = 1;
      return;
    }
    const syncedArg = args.find((a) => a.startsWith('--synced='));
    const synced = syncedArg ? syncedArg.slice('--synced='.length).split(',').filter(Boolean) : [];
    const existing = synced.map((id) => ({ nodeId: `synced:${id}`, name: id, manifestId: id, isComponentSet: true }));
    const assembly = planCompositionAssembly(plan, manifest as never, existing);
    if (json) {
      console.log(JSON.stringify({ ok: true, ready: assembly.ready, missingComponentIds: assembly.missingComponentIds, steps: assembly.steps }, null, 2));
    } else {
      console.log(`\n🧩 Figma 조립 dry-run · 노드 ${assembly.steps.length}개 · ${assembly.ready ? '조립 준비 완료' : '동기화 필요'}`);
      for (const step of assembly.steps) {
        console.log(`  ${step.action === 'instantiate' ? '✓' : '✗'} ${step.path} ${step.figmaName}${step.variant ? ` variant=${step.variant}` : ''}${step.type ? ` type=${step.type}` : ''}`);
      }
      if (assembly.missingComponentIds.length > 0) {
        console.log(`⚠️ 먼저 동기화할 컴포넌트: ${assembly.missingComponentIds.join(', ')}`);
      }
      console.log('');
    }
    return;
  }
  if (args.includes('--code')) {
    if (!report.ok || !plan) {
      formatCompositionReportLines(report).forEach((line) => console.error(line));
      process.exitCode = 1;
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
    if (format === 'react') {
      for (const line of formatMissingComponentWarnings(plan, manifest as AtomManifest, 'ko')) {
        console.error(line);
      }
    }
    // Generated imports are '@/components/ui/*', but init creates no
    // tsconfig alias and a src/ layout maps @ elsewhere; warn with the
    // exact fix instead of leaving a bare TS2307 at compile time.
    const configFile = ['tsconfig.json', 'jsconfig.json']
      .map((name) => path.join(process.cwd(), name))
      .find((candidate) => fs.existsSync(candidate));
    const aliasStatus = atAliasStatus(configFile ? fs.readFileSync(configFile, 'utf-8') : null);
    if (format === 'react' && aliasStatus !== 'ok') {
      console.error(`⚠️ 생성 코드의 '@/components/ui/*' import가 이 프로젝트에서 해석되지 않습니다 (${aliasStatus === 'missing' ? 'tsconfig에 @/* 경로 없음' : '@/*가 프로젝트 루트가 아닌 곳을 가리킴'}; 컴포넌트는 components/ui에 설치됩니다). tsconfig.json에 추가하세요: ${AT_ALIAS_FIX}`);
    }
    console.log(planToCode(plan, manifest as AtomManifest, format, { aliasStatus }));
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
