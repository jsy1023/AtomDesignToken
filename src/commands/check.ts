import fs from 'fs';
import path from 'path';
import { JUDGMENT_LOG_RELATIVE_PATH, summarizeJudgments } from '../../lib/services/judgmentFeedback';
import { formatSlopFindings } from '../../lib/services/slopAudit';
import { findSemanticPresetDivergence, findUnknownActiveTheme, findUnresolvedTokenReferences, formatSemanticPresetDivergenceLines, formatUnknownActiveThemeLine, formatUnresolvedTokenReferenceLines, semanticPresetDivergenceRemedy, type SemanticPresetDivergence, type UnknownActiveTheme, type UnresolvedTokenReference } from '../../lib/services/tokenReferenceAudit';
import { findInvalidTokenValues, formatInvalidTokenValueLines, type InvalidTokenValue } from '../../lib/services/tokenValueAudit';
import { findDuplicateTokenVariables, findInvalidTokenVariables, formatDuplicateTokenVariableLines, formatInvalidTokenVariableLines, type DuplicateTokenVariable, type InvalidTokenVariable } from '../../lib/services/tokenVariableAudit';
import { isUnifiedTokensDocument } from '../../lib/tokens';
import { findStaleGeneratedCss, formatStaleGeneratedCssLines, type StaleGeneratedCss } from '../../lib/services/cssDriftAudit';
import { compileTokensToCss } from '../tokenCompiler';
import { scanSlopTargets } from '../../lib/services/slopScan';
import { handleList } from './add';
import { handleBundle } from './bundle';
import { args, command, emitJsonCliError, unknownNameError } from './context';
import { handleInstructions } from './instructions';
import { handleManifest } from './manifest';
import { handleAnalyze, handleRefactor, handleSchema, handleSkillInstall, handleSubmit, handleSync } from './project';
import { handleFeedback, handleRelease } from './release';
import { handleTheme } from './theme';
import { decodeAuthoredText, parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import { handleBuildTokens, handleTokens } from './tokens';

/**
 * Anti-AI-Slop gate: `check slop [dir...] [--json]` (alias `check --slop`).
 * Scans screens for gradients, glow/blur, decorative shadows, hover
 * lifts, nested cards, and cliche copy. Error findings exit 1 so CI
 * blocks them; warnings (cliche copy) are reported but pass.
 */
export function handleCheckSlop() {
  const cwd = process.cwd();
  // Only the subcommand token is dropped: with the `check slop` spelling
  // the first positional is the subcommand, so a later "slop" is a target
  // directory literally named slop; with `check --slop` every positional
  // is a target. Dropping every "slop" silently audited the default dirs
  // and passed while the named directory was never scanned.
  const rest = args.slice(1);
  if (!rest.includes('--slop')) {
    const subIndex = rest.findIndex((a) => !a.startsWith('-'));
    if (subIndex >= 0 && rest[subIndex] === 'slop') rest.splice(subIndex, 1);
  }
  const targets = rest.filter((a) => !a.startsWith('-'));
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

/**
 * Dangling/cyclic SSOT aliases: manifest and instructions regenerate
 * around a typo'd reference, so drift checks alone pass while the CSS
 * and Figma export carry the literal "{...}" value. A missing or
 * malformed SSOT is the manifest half's error to report, not this one's.
 */
function auditTokenReferences(): UnresolvedTokenReference[] {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json')));
    return isUnifiedTokensDocument(parsed) ? findUnresolvedTokenReferences(parsed) : [];
  } catch {
    return [];
  }
}

/**
 * theme.activeThemeId naming no preset: the compiled :root silently
 * loses the active theme. Same SSOT-read contract as
 * auditTokenReferences.
 */
function auditActiveTheme(): UnknownActiveTheme | null {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json')));
    return isUnifiedTokensDocument(parsed) ? findUnknownActiveTheme(parsed) : null;
  } catch {
    return null;
  }
}

/**
 * Semantic edits the active preset silently overrides in :root and in
 * the Figma export: drift checks pass because the generated files
 * match the SSOT, while the edited value never renders. Same
 * SSOT-read contract as auditTokenReferences.
 */
function auditSemanticPresetDivergence(): SemanticPresetDivergence[] {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json')));
    return isUnifiedTokensDocument(parsed) ? findSemanticPresetDivergence(parsed) : [];
  } catch {
    return [];
  }
}

/**
 * Values of the wrong kind for their $type (color = "12px"): references
 * resolve and drift checks pass, but the compiled CSS drops silently
 * and the Figma export carries the literal. Same SSOT-read contract as
 * auditTokenReferences.
 */
function auditTokenValues(): InvalidTokenValue[] {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json')));
    return isUnifiedTokensDocument(parsed) ? findInvalidTokenValues(parsed) : [];
  } catch {
    return [];
  }
}

/**
 * Duplicate CSS variable declarations: the later :root declaration
 * silently wins, so drift checks pass while a token's value is
 * replaced. Same SSOT-read contract as auditTokenReferences.
 */
function auditTokenVariables(): { duplicates: DuplicateTokenVariable[]; invalid: InvalidTokenVariable[] } {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json')));
    return isUnifiedTokensDocument(parsed)
      ? { duplicates: findDuplicateTokenVariables(parsed), invalid: findInvalidTokenVariables(parsed) }
      : { duplicates: [], invalid: [] };
  } catch {
    return { duplicates: [], invalid: [] };
  }
}

/**
 * Generated CSS left behind by an SSOT edit: manifest and instructions
 * regenerate around the new token values, so drift checks pass while
 * css/atom-ui.css still paints the old ones. A missing/uncompilable SSOT
 * is the other audits' error to report, not this one's.
 */
function auditCssDrift(): StaleGeneratedCss[] {
  try {
    const cwd = process.cwd();
    const parsed: unknown = parseJsonStrict(fs.readFileSync(path.join(cwd, 'tokens', 'tokens.json')));
    if (!isUnifiedTokensDocument(parsed)) return [];
    const readIfFile = (rel: string) => {
      const file = path.join(cwd, rel);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? decodeAuthoredText(fs.readFileSync(file)) : null;
    };
    return findStaleGeneratedCss(compileTokensToCss(parsed as Record<string, any>), {
      atomUiCss: readIfFile('css/atom-ui.css'),
      tokensCss: readIfFile('css/tokens.css'),
    });
  } catch {
    return [];
  }
}

/** Umbrella gate: manifest drift + AI instructions sync + SSOT references. */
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
    const unresolved = auditTokenReferences();
    const invalidValues = auditTokenValues();
    const { duplicates: duplicateVariables, invalid: invalidVariables } = auditTokenVariables();
    const unknownActiveTheme = auditActiveTheme();
    const divergence = auditSemanticPresetDivergence();
    const staleCss = auditCssDrift();
    const ok = manifest.exitCode === 0 && instructions.exitCode === 0 && unresolved.length === 0 && invalidValues.length === 0 && duplicateVariables.length === 0 && invalidVariables.length === 0 && !unknownActiveTheme && divergence.length === 0 && staleCss.length === 0;
    console.log(JSON.stringify({
      ok,
      manifest: manifest.data,
      instructions: instructions.data,
      tokenReferences: { ok: unresolved.length === 0, unresolved },
      tokenValues: { ok: invalidValues.length === 0, invalid: invalidValues },
      tokenVariables: { ok: duplicateVariables.length === 0 && invalidVariables.length === 0, duplicates: duplicateVariables, invalid: invalidVariables },
      activeTheme: { ok: !unknownActiveTheme && divergence.length === 0, unknown: unknownActiveTheme, divergence },
      cssDrift: { ok: staleCss.length === 0, stale: staleCss },
    }, null, 2));
    const exitCode = manifest.exitCode || instructions.exitCode || (unresolved.length > 0 || invalidValues.length > 0 || duplicateVariables.length > 0 || invalidVariables.length > 0 || unknownActiveTheme || divergence.length > 0 || staleCss.length > 0 ? 1 : 0);
    if (exitCode) process.exitCode = exitCode;
    return;
  }
  handleManifest();
  if (!process.exitCode) handleInstructions();
  if (!process.exitCode) {
    const unresolved = auditTokenReferences();
    if (unresolved.length > 0) {
      console.error(`❌ 해결되지 않는 토큰 참조 ${unresolved.length}건 (tokens/tokens.json):`);
      formatUnresolvedTokenReferenceLines(unresolved).forEach((line) => console.error(`  - ${line}`));
      console.error('  ↳ 참조를 고친 뒤 manifest와 AI 지시문을 다시 생성하세요\n');
      process.exitCode = 1;
      return;
    }
    const invalidValues = auditTokenValues();
    if (invalidValues.length > 0) {
      console.error(`❌ 토큰 타입과 맞지 않는 값 ${invalidValues.length}건 (tokens/tokens.json):`);
      formatInvalidTokenValueLines(invalidValues).forEach((line) => console.error(`  - ${line}`));
      process.exitCode = 1;
      return;
    }
    const { duplicates: duplicateVariables, invalid: invalidVariables } = auditTokenVariables();
    if (invalidVariables.length > 0) {
      console.error(`❌ CSS 변수가 없거나 잘못된 토큰 ${invalidVariables.length}건 (tokens/tokens.json):`);
      formatInvalidTokenVariableLines(invalidVariables).forEach((line) => console.error(`  - ${line}`));
      process.exitCode = 1;
      return;
    }
    if (duplicateVariables.length > 0) {
      console.error(`❌ 중복 선언된 CSS 변수 ${duplicateVariables.length}건 (tokens/tokens.json):`);
      formatDuplicateTokenVariableLines(duplicateVariables).forEach((line) => console.error(`  - ${line}`));
      process.exitCode = 1;
      return;
    }
    const unknownActiveTheme = auditActiveTheme();
    if (unknownActiveTheme) {
      console.error('❌ 활성 테마를 찾을 수 없습니다 (tokens/tokens.json):');
      console.error(`  - ${formatUnknownActiveThemeLine(unknownActiveTheme)}`);
      process.exitCode = 1;
      return;
    }
    const divergence = auditSemanticPresetDivergence();
    if (divergence.length > 0) {
      console.error(`❌ 시맨틱 토큰 편집이 활성 테마에 덮입니다 ${divergence.length}건 (tokens/tokens.json):`);
      formatSemanticPresetDivergenceLines(divergence).forEach((line) => console.error(`  - ${line}`));
      console.error(`  ↳ ${semanticPresetDivergenceRemedy(divergence[0].activeThemeId)}\n`);
      process.exitCode = 1;
      return;
    }
    const staleCss = auditCssDrift();
    if (staleCss.length > 0) {
      console.error(`❌ 생성 CSS가 토큰 SSOT와 다릅니다 ${staleCss.length}건 (화면은 옛 토큰 값으로 그려져요):`);
      formatStaleGeneratedCssLines(staleCss).forEach((line) => console.error(`  - ${line}`));
      console.error('  ↳ npx atomsystem build:tokens 로 다시 생성하세요\n');
      process.exitCode = 1;
      return;
    }
  }
  if (!process.exitCode) console.log('✅ check 통과: manifest·AI 지시문·생성 CSS가 동기화되어 있어요.\n');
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
