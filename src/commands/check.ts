import fs from 'fs';
import path from 'path';
import { JUDGMENT_LOG_RELATIVE_PATH, summarizeJudgments } from '../../lib/services/judgmentFeedback';
import { formatSlopFindings } from '../../lib/services/slopAudit';
import { scanSlopTargets } from '../../lib/services/slopScan';
import { handleList } from './add';
import { handleBundle } from './bundle';
import { args, command, emitJsonCliError, unknownNameError } from './context';
import { handleInstructions } from './instructions';
import { handleManifest } from './manifest';
import { handleAnalyze, handleRefactor, handleSchema, handleSkillInstall, handleSubmit, handleSync } from './project';
import { handleFeedback, handleRelease } from './release';
import { handleTheme } from './theme';
import { handleBuildTokens, handleTokens } from './tokens';

/**
 * Anti-AI-Slop gate: `check slop [dir...] [--json]` (alias `check --slop`).
 * Scans screens for gradients, glow/blur, decorative shadows, hover
 * lifts, nested cards, and cliche copy. Error findings exit 1 so CI
 * blocks them; warnings (cliche copy) are reported but pass.
 */
export function handleCheckSlop() {
  const cwd = process.cwd();
  const targets = args.slice(1).filter((a) => !a.startsWith('-') && a !== 'slop');
  const scanDirs = targets.length > 0 ? targets : ['app', 'src', 'pages', 'components', 'css', 'lib'];
  // Same false-green guard as refactor: a mistyped target must not
  // scan 0 files and pass.
  const missing = scanDirs.filter((dir) => !fs.existsSync(path.resolve(cwd, dir)));
  if (targets.length > 0 && missing.length > 0) {
    emitJsonCliError(`Slop audit target not found: ${missing.join(', ')}`, { missing });
    console.error(`\n❌ Slop audit target not found: ${missing.join(', ')}`);
    console.error('   Check the path, or run "npx atomsystem check slop <dir>..." with existing directories.\n');
    process.exitCode = 2;
    return;
  }
  const existing = scanDirs.filter((dir, i) =>
    !missing.includes(dir) &&
    scanDirs.findIndex((other) => path.resolve(cwd, other) === path.resolve(cwd, dir)) === i);
  if (existing.length === 0) {
    emitJsonCliError(`None of the default slop audit directories exist here: ${scanDirs.join(', ')}`, { scanDirs });
    console.error(`\n❌ None of the default slop audit directories exist here: ${scanDirs.join(', ')}`);
    console.error('   Run from the project root, or name the directories to scan: npx atomsystem check slop <dir>...\n');
    process.exitCode = 2;
    return;
  }
  const result = scanSlopTargets(cwd, existing);
  if (result.scannedFiles === 0) {
    // Targets exist but nothing was audited: an exempt-only tree
    // (fresh init: components/ui + css/atom-ui.css) or a non-source
    // file target (plan .json). Passing here would turn the CI gate
    // into a false green, same as the mistyped-target guard above.
    if (args.includes('--json')) {
      console.log(JSON.stringify({ scannedFiles: 0, errors: 0, warnings: 0, findings: [], error: `No scannable source files under: ${existing.join(', ')}` }, null, 2));
    }
    console.error(`\n❌ Anti-Slop 감사 대상 파일이 0개입니다 (${existing.join(', ')}).`);
    console.error('   설치된 components/ui와 생성 CSS(atom-ui.css·tokens.css)는 감사 제외 대상입니다. 화면 소스가 있는 디렉터리를 지정하세요: npx atomsystem check slop <dir>...\n');
    process.exitCode = 2;
    return;
  }
  if (args.includes('--json')) {
    console.log(JSON.stringify({ scannedFiles: result.scannedFiles, errors: result.errors, warnings: result.warnings, findings: result.findings }, null, 2));
  } else if (result.findings.length === 0) {
    console.log(`\n✅ Anti-Slop 감사 통과: ${result.scannedFiles}개 파일, 0건 (${existing.join(', ')})\n`);
  } else {
    console.log(`\n🔍 Anti-Slop 감사: ${result.scannedFiles}개 파일, 오류 ${result.errors}건 · 경고 ${result.warnings}건\n`);
    formatSlopFindings(result.findings).forEach((line) => console.log(`  ${line}`));
    console.log(result.errors > 0
      ? '\n❌ 장식 패턴을 단색·보더·타이포·여백으로 바꾸세요. 의도적 사용은 해당 줄에 atom-ignore 사유를 남기세요.\n'
      : '\n⚠ 경고만 있어 통과합니다. 카피를 구체적인 문구로 다듬어 보세요.\n');
  }
  if (result.errors > 0) process.exitCode = 1;
}

/** Umbrella gate: manifest drift + AI instructions sync in one command. */
export function handleCheck() {
  if (args.includes('--slop')) { handleCheckSlop(); return; }
  // First non-flag, so `check --cwd=<path> tokens` / `check --json tokens`
  // still dispatch instead of silently running the bare gate.
  const sub = args.slice(1).find((a) => !a.startsWith('-'));
  const grouped: Record<string, () => void> = {
    manifest: () => { if (!args.includes('--check')) args.push('--check'); handleManifest(); },
    instructions: () => { if (!args.includes('--check')) args.push('--check'); handleInstructions(); },
    tokens: () => {
      // Bare `check tokens` is the audit gate, like `check manifest`
      // implies --check; an explicit mode flag always wins.
      const modes = ['--audit', '--cleanup', '--contrast', '--contrast-options', '--export-figma'];
      if (!modes.some((m) => args.includes(m)) && !args.some((a) => a.startsWith('--rename='))) {
        args.push('--audit');
      }
      args.splice(0, 1, 'tokens'); args.splice(args.indexOf('tokens', 1), 1); handleTokens();
    },
    bundle: () => handleBundle(),
    slop: () => handleCheckSlop(),
    release: () => handleRelease(),
    feedback: () => {
      // Bare `check feedback` reads the project judgment log that the
      // studio/MCP record_judgment writes; no log yet means no judgments
      // to aggregate, not a usage error.
      if (!args.includes('--report')) {
        if (!fs.existsSync(path.join(process.cwd(), JUDGMENT_LOG_RELATIVE_PATH))) {
          if (args.includes('--json')) {
            // Same report shape as a real log (total 0), so an agent
            // appending --json uniformly still gets one parseable
            // object in a fresh project; log/logExists say why empty.
            const thresholdArg = args.find((a) => a.startsWith('--threshold='));
            const threshold = thresholdArg ? Number(thresholdArg.slice('--threshold='.length)) : undefined;
            console.log(JSON.stringify(
              { ...summarizeJudgments([], { threshold }), log: JUDGMENT_LOG_RELATIVE_PATH, logExists: false },
              null, 2,
            ));
          } else {
            console.log(`\nℹ 아직 판정 로그가 없어요 (${JUDGMENT_LOG_RELATIVE_PATH}). 스튜디오나 MCP record_judgment로 승인/반려를 기록하면 여기서 집계돼요.\n`);
          }
          return;
        }
        args.push('--report', JUDGMENT_LOG_RELATIVE_PATH);
      }
      handleFeedback();
    },
  };
  if (sub && grouped[sub]) { grouped[sub](); return; }
  if (sub && !sub.startsWith('-')) {
    unknownNameError('check target', sub, Object.keys(grouped),
      `Use: ${Object.keys(grouped).join(' | ')} (or no target for the full gate)`);
    return;
  }
  if (!args.includes('--check')) args.push('--check');
  if (args.includes('--json')) {
    // One parseable object for the whole gate. Both halves run even
    // when the manifest drifted, so one CI pass names every stale
    // guide file too; the exit code is the first failing half's.
    const manifest = handleManifest(true);
    const instructions = handleInstructions(true);
    const ok = manifest.exitCode === 0 && instructions.exitCode === 0;
    console.log(JSON.stringify({ ok, manifest: manifest.data, instructions: instructions.data }, null, 2));
    const exitCode = manifest.exitCode || instructions.exitCode;
    if (exitCode) process.exitCode = exitCode;
    return;
  }
  handleManifest();
  if (!process.exitCode) handleInstructions();
  if (!process.exitCode) console.log('✅ check 통과: manifest와 AI 지시문이 동기화되어 있어요.\n');
}

/** Advanced tooling grouped under one verb; legacy names remain aliases. */
export function handleDev() {
  const sub = args.slice(1).find((a) => !a.startsWith('-'));
  const grouped: Record<string, () => void> = {
    sync: () => handleSync(args.includes('--json')), schema: handleSchema, refactor: handleRefactor,
    analyze: handleAnalyze, skill: handleSkillInstall,
    list: () => handleList(args.includes('--json')),
    'build:tokens': handleBuildTokens, compile: handleBuildTokens,
    submit: () => handleSubmit(args.slice(1).find((a) => a === '-' || !a.startsWith('-')), args.includes('--json')), register: () => handleSubmit(args.slice(1).find((a) => a === '-' || !a.startsWith('-')), args.includes('--json')),
    theme: () => { void handleTheme(args.slice(2).find((a) => !a.startsWith('-'))); },
  };
  if (sub && grouped[sub]) { args.splice(0, 1, sub); args.splice(args.indexOf(sub, 1), 1); grouped[sub](); return; }
  if (sub && !sub.startsWith('-')) {
    unknownNameError('dev command', sub, Object.keys(grouped),
      `사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]`);
    return;
  }
  emitJsonCliError(`사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]`);
  console.error(`\n❌ 사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]\n`);
  process.exitCode = 2;
}
