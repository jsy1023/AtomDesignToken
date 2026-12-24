import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '../tokenCompiler';
import { writeBundledCssAssets } from '../../lib/services/cssBundleWriter';
import { auditTokenUsage, formatTokenAuditLines } from '../../lib/services/tokenAudit';
import { buildTokenCleanupReport, collectTokenCleanupSources, formatTokenCleanupLines, renderTokenCleanupMarkdown } from '../../lib/services/tokenCleanup';
import { formatTokenRenameLines, planTokenRename } from '../../lib/services/tokenRename';
import { auditTokenContrast, formatContrastLines, primaryContrastOptions, formatPrimaryContrastOptions } from '../../lib/services/tokenContrast';
import { exportFigmaVariables } from '../../lib/services/figmaVariablesExport';
import { findUnknownActiveTheme, findUnresolvedTokenReferences, formatUnknownActiveThemeLine, formatUnresolvedTokenReferenceLines } from '../../lib/services/tokenReferenceAudit';
import { findInvalidTokenValues, formatInvalidTokenValueLines } from '../../lib/services/tokenValueAudit';
import { findDuplicateTokenVariables, findInvalidTokenVariables, formatDuplicateTokenVariableLines, formatInvalidTokenVariableLines } from '../../lib/services/tokenVariableAudit';
import { isUnifiedTokensDocument, type UnifiedTokensDocument } from '../../lib/tokens';
import { REFRESH_MANIFEST_DESTINATIONS, args, blockedDestinations, emitJsonCliError, failOnRegistryErrors, registryErrorWarning, isStdoutOut, refreshManifest, writeOutTarget } from './context';
import { loadAtomManifest, malformedSsotForOwnManifest, reportMalformedSsotGate, reportManifestLoadFailure } from './manifestFile';

/**
 * Read the project SSOT for the tokens commands. These readers used to
 * JSON.parse and cast, so a shape-wrong tokens/tokens.json (`[]`,
 * `{"tokens":"x"}`) compiled to empty CSS / zero contrast pairs / an empty
 * Figma export while exiting 0 — the same malformed-SSOT class sync and
 * submit already refuse (findMalformedSsotFiles). Throw with the file named
 * so every caller reports exit 2 before writing anything.
 */
function readSsotTokens(): UnifiedTokensDocument {
  const tokenJsonPath = path.join(process.cwd(), 'tokens', 'tokens.json');
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
  } catch (err: any) {
    throw new Error(`tokens/tokens.json을 읽을 수 없습니다: ${err.message}`);
  }
  if (!isUnifiedTokensDocument(parsed)) {
    throw new Error(
      'tokens/tokens.json이 통합 토큰 문서(palette/theme/components)가 아닙니다. ' +
        '파일을 고치거나 비켜 두고 다시 시작하세요.'
    );
  }
  return parsed;
}

/** Machine-readable outcome of `build:tokens --json` (alias `compile`). */
export interface BuildTokensResult {
  ok: boolean;
  filesWritten?: string[];
  instructionsSynced?: string[];
  manifest?: { file: string; contentHash: string };
  templateErrors?: string[];
  specErrors?: Array<{ file: string; errors: string[] }>;
  blocked?: string[];
  error?: string;
}

export function handleBuildTokens() {
  const json = args.includes('--json');
  // In --json mode stdout carries exactly one JSON object; the human
  // compile log (manifest/guide ✓ lines, success banner) moves to
  // stderr, like init/add/skill install.
  const log = console.log;
  if (json) console.log = (...a: unknown[]) => console.error(...a);
  let result: BuildTokensResult;
  try {
    result = runBuildTokens();
  } finally {
    console.log = log;
  }
  if (json) console.log(JSON.stringify(result, null, 2));
}

function runBuildTokens(): BuildTokensResult {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    process.exitCode = 2;
    return { ok: false, error: `tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.` };
  }

  // Check every destination shape before writing: the CSS bundle
  // (tokens.css is written before atom-ui.css is read) and the
  // manifest/guides refreshManifest rewrites afterwards. A directory
  // at any of them used to surface as a raw EISDIR message only after
  // earlier files were already written.
  const blocked = blockedDestinations(cwd, [
    path.join('css', 'tokens.css'),
    path.join('css', 'atom-ui.css'),
    ...REFRESH_MANIFEST_DESTINATIONS,
  ]);
  if (blocked.length > 0) {
    console.error('\n❌ Cannot build tokens; blocked destination(s):');
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path(s), then run "npx atomsystem build:tokens" again. Nothing was written.\n');
    process.exitCode = 2;
    return { ok: false, blocked, error: 'Cannot build tokens; blocked destination(s). Nothing was written.' };
  }

  try {
    const tokens = readSsotTokens();
    const css = compileTokensToCss(tokens);
    writeBundledCssAssets(cwd, css);
    const refreshed = refreshManifest(cwd);
    failOnRegistryErrors(refreshed);
    const registryWarning = registryErrorWarning(refreshed);
    console.log(registryWarning
      ? `\n${registryWarning}\n`
      : `\n✨ Successfully compiled tokens to ${path.relative(cwd, cssPath)}!\n`);
    return {
      // Registry errors flip the exit code to 1 (failOnRegistryErrors):
      // the CSS/manifest were written, but a dropped template/spec must
      // not read as a clean ok to a machine caller either.
      ok: refreshed.templateErrors.length === 0 && refreshed.specErrors.length === 0,
      filesWritten: ['css/tokens.css', 'css/atom-ui.css', 'atom.manifest.json'],
      instructionsSynced: refreshed.instructionsUpdated,
      manifest: { file: 'atom.manifest.json', contentHash: refreshed.manifest.contentHash },
      templateErrors: refreshed.templateErrors,
      specErrors: refreshed.specErrors,
    };
  } catch (err: any) {
    console.error(`\n❌ Failed to compile tokens: ${err.message}\n`);
    process.exitCode = 2;
    return { ok: false, error: `Failed to compile tokens: ${err.message}` };
  }
}

/** `atomsystem tokens --audit [--json] [--manifest=<path>]` */
export function handleTokens() {
  const json = args.includes('--json');
  if (args.includes('--export-figma')) {
    try {
      const ssot = readSsotTokens();
      // Same refusal for a value of the wrong kind (color = "12px"):
      // the export would carry it as a Figma color variable verbatim.
      const invalidValues = findInvalidTokenValues(ssot);
      if (invalidValues.length > 0) {
        const lines = formatInvalidTokenValueLines(invalidValues);
        emitJsonCliError(`토큰 타입과 맞지 않는 값 ${invalidValues.length}건 — Figma variables를 내보내지 않았습니다`, { invalidValues });
        console.error(`\n❌ 토큰 타입과 맞지 않는 값 ${invalidValues.length}건 — Figma variables를 내보내지 않았습니다.`);
        lines.forEach((line) => console.error(`  - ${line}`));
        process.exitCode = 1;
        return;
      }
      // A missing/malformed `variable` would silently drop the token
      // from the export (or carry an unusable cssVariable into Figma).
      const invalidVariables = findInvalidTokenVariables(ssot);
      if (invalidVariables.length > 0) {
        const lines = formatInvalidTokenVariableLines(invalidVariables);
        emitJsonCliError(`CSS 변수가 없거나 잘못된 토큰 ${invalidVariables.length}건 — Figma variables를 내보내지 않았습니다`, { invalidVariables });
        console.error(`\n❌ CSS 변수가 없거나 잘못된 토큰 ${invalidVariables.length}건 — Figma variables를 내보내지 않았습니다.`);
        lines.forEach((line) => console.error(`  - ${line}`));
        process.exitCode = 1;
        return;
      }
      // Duplicate CSS variables would export as colliding Figma
      // variables while the later :root declaration silently wins.
      const duplicateVariables = findDuplicateTokenVariables(ssot);
      if (duplicateVariables.length > 0) {
        const lines = formatDuplicateTokenVariableLines(duplicateVariables);
        emitJsonCliError(`중복 선언된 CSS 변수 ${duplicateVariables.length}건 — Figma variables를 내보내지 않았습니다`, { duplicateVariables });
        console.error(`\n❌ 중복 선언된 CSS 변수 ${duplicateVariables.length}건 — Figma variables를 내보내지 않았습니다.`);
        lines.forEach((line) => console.error(`  - ${line}`));
        process.exitCode = 1;
        return;
      }
      // A dangling alias (or raw --atom-* variable typo) would be emitted
      // as the literal value; refuse before writing anything the designer
      // would import. Declaration audits above run first: a broken
      // `variable` declaration makes its references dangle secondarily,
      // and the declaration is the diagnosis the user needs.
      const unresolved = findUnresolvedTokenReferences(ssot);
      if (unresolved.length > 0) {
        const lines = formatUnresolvedTokenReferenceLines(unresolved);
        emitJsonCliError(`해결되지 않는 토큰 참조 ${unresolved.length}건 — Figma variables를 내보내지 않았습니다`, { unresolved });
        console.error(`\n❌ 해결되지 않는 토큰 참조 ${unresolved.length}건 — Figma variables를 내보내지 않았습니다.`);
        lines.forEach((line) => console.error(`  - ${line}`));
        console.error('  ↳ tokens/tokens.json의 참조를 고친 뒤 다시 실행하세요\n');
        process.exitCode = 1;
        return;
      }
      // An unknown activeThemeId would export the semantic base
      // instead of the active preset the designer thinks is applied.
      const unknownActiveTheme = findUnknownActiveTheme(ssot);
      if (unknownActiveTheme) {
        emitJsonCliError('활성 테마를 찾을 수 없습니다 — Figma variables를 내보내지 않았습니다', { unknownActiveTheme });
        console.error('\n❌ 활성 테마를 찾을 수 없습니다 — Figma variables를 내보내지 않았습니다.');
        console.error(`  - ${formatUnknownActiveThemeLine(unknownActiveTheme)}`);
        process.exitCode = 1;
        return;
      }
      const exported = exportFigmaVariables(ssot);
      const outArg = args.find((a) => a.startsWith('--out='));
      const payload = JSON.stringify(exported, null, 2) + '\n';
      if (outArg) {
        const outValue = outArg.slice('--out='.length);
        // --json reports the --out result as one object on stdout (human
        // line on stderr), same contract as tokens --cleanup --json;
        // --out=- --json would mix the DTCG document and the report on
        // stdout, so it is a usage error like plan --fix --out=- --json.
        // Bare --export-figma --json needs no branch: the DTCG payload
        // already is the one parseable object.
        if (json && isStdoutOut(outValue)) {
          emitJsonCliError('--out=- (stdout) 와 --json은 함께 쓸 수 없습니다 — DTCG JSON만 받으려면 --json을 빼고, JSON 리포트가 필요하면 --out=<path>를 지정하세요');
          console.error('\n❌ --out=- (stdout) 와 --json은 함께 쓸 수 없습니다 — DTCG JSON만 받으려면 --json을 빼고, JSON 리포트가 필요하면 --out=<path>를 지정하세요\n');
          process.exitCode = 2;
          return;
        }
        const writeError = writeOutTarget(process.cwd(), outValue, payload);
        if (writeError) {
          emitJsonCliError(`Figma variables를 쓸 수 없습니다: ${writeError}`);
          console.error(`\n❌ Figma variables를 쓸 수 없습니다: ${writeError}\n`);
          process.exitCode = 2;
          return;
        }
        if (!isStdoutOut(outValue)) {
          const outPath = path.resolve(process.cwd(), outValue);
          if (json) {
            console.error(`\n🎨 Figma variables (DTCG) ${exported.exported.length}개 → ${outPath}\n`);
            console.log(JSON.stringify({
              ok: true,
              out: outPath,
              count: exported.exported.length,
              exported: exported.exported,
              skipped: exported.skipped,
            }, null, 2));
          } else {
            console.log(`\n🎨 Figma variables (DTCG) ${exported.exported.length}개 → ${outPath}\n`);
          }
        }
      } else {
        console.log(payload);
      }
    } catch { emitJsonCliError('tokens/tokens.json을 읽을 수 없습니다. 제안: npx atomsystem init 으로 프로젝트를 초기화하세요'); console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast-options')) {
    try {
      const tokens = readSsotTokens();
      const opts = primaryContrastOptions(tokens);
      if (json) console.log(JSON.stringify(opts, null, 2));
      else { console.log(''); formatPrimaryContrastOptions(opts).forEach((l) => console.log(l)); console.log(''); }
    } catch { emitJsonCliError('tokens/tokens.json을 읽을 수 없습니다.'); console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast')) {
    try {
      const tokens = readSsotTokens();
      const pairs = auditTokenContrast(tokens);
      if (json) console.log(JSON.stringify(pairs, null, 2));
      else { console.log(''); formatContrastLines(pairs).forEach((l) => console.log(l)); console.log(''); }
      if (pairs.some((p) => !p.aa)) process.exitCode = 1;
    } catch { emitJsonCliError('tokens/tokens.json을 읽을 수 없습니다. 제안: npx atomsystem init 으로 프로젝트를 초기화하세요'); console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  const renameArg = args.find((a) => a.startsWith('--rename='));
  if (renameArg) {
    // Extra '=' segments used to be silently dropped (--rename=a=b=c
    // renamed a->b); surrounding spaces made a real id look unknown.
    const renameParts = renameArg.slice('--rename='.length).split('=').map((part) => part.trim());
    const [oldId, newId] = renameParts;
    if (renameParts.length !== 2 || !oldId || !newId) {
      emitJsonCliError('사용법: npx atomsystem tokens --rename=<기존토큰>=<새토큰> [--json] [--manifest=<path>] (dry-run)');
      console.error('\n❌ 사용법: npx atomsystem tokens --rename=<기존토큰>=<새토큰> [--json] [--manifest=<path>] (dry-run)\n');
      process.exitCode = 2;
      return;
    }
    const manifestArg = args.find((a) => a.startsWith('--manifest='));
    const manifestPath = manifestArg
      ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
      : path.join(process.cwd(), 'atom.manifest.json');
    const { manifest, errors } = loadAtomManifest(manifestPath);
    if (!manifest) {
      reportManifestLoadFailure(manifestPath, errors);
      return;
    }
    try {
      // SSOT is optional for the impact report, but a present-but-malformed
      // one must not silently report zero SSOT references as "safe".
      const ssot = fs.existsSync(path.join(process.cwd(), 'tokens', 'tokens.json'))
        ? readSsotTokens()
        : null;
      const impact = planTokenRename(manifest, ssot, oldId, newId);
      if (json) console.log(JSON.stringify(impact, null, 2));
      else { console.log(''); formatTokenRenameLines(impact).forEach((l) => console.log(l)); console.log(''); }
      if (!impact.safe) process.exitCode = 1;
    } catch (err: any) {
      emitJsonCliError(err.message);
      console.error(`\n❌ ${err.message}\n`);
      process.exitCode = 2;
    }
    return;
  }
  if (args.includes('--cleanup')) {
    const manifestArg = args.find((a) => a.startsWith('--manifest='));
    const manifestPath = manifestArg
      ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
      : path.join(process.cwd(), 'atom.manifest.json');
    const malformedFiles = malformedSsotForOwnManifest(process.cwd(), manifestPath);
    if (malformedFiles.length > 0) {
      reportMalformedSsotGate(malformedFiles, 'Token cleanup was not reported from a stale atom.manifest.json; nothing was written.');
      return;
    }
    const { manifest, errors } = loadAtomManifest(manifestPath);
    if (!manifest) {
      reportManifestLoadFailure(manifestPath, errors);
      return;
    }
    const sources = collectTokenCleanupSources(process.cwd());
    const report = buildTokenCleanupReport(manifest, sources);
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outValue = outArg.slice('--out='.length);
      // stdout cannot carry both the markdown report (--out=-) and the
      // --json report; --out=<file> --json used to print only the human
      // line on stdout, so a machine caller got no parseable object.
      if (json && isStdoutOut(outValue)) {
        emitJsonCliError('--out=- (stdout) 와 --json은 함께 쓸 수 없습니다 — 마크다운만 받으려면 --json을 빼고, JSON 리포트가 필요하면 --out=<path>를 지정하세요');
        console.error('\n❌ --out=- (stdout) 와 --json은 함께 쓸 수 없습니다 — 마크다운만 받으려면 --json을 빼고, JSON 리포트가 필요하면 --out=<path>를 지정하세요\n');
        process.exitCode = 2;
        return;
      }
      const writeError = writeOutTarget(process.cwd(), outValue, renderTokenCleanupMarkdown(report));
      if (writeError) {
        emitJsonCliError(`토큰 정리 리포트를 쓸 수 없습니다: ${writeError}`);
        console.error(`\n❌ 토큰 정리 리포트를 쓸 수 없습니다: ${writeError}\n`);
        process.exitCode = 2;
        return;
      }
      if (!isStdoutOut(outValue)) {
        const outPath = path.resolve(process.cwd(), outValue);
        if (json) {
          console.error(`\n🧹 토큰 정리 리포트 → ${outPath}\n`);
          console.log(JSON.stringify({ ok: true, out: outPath, ...report }, null, 2));
        } else {
          console.log(`\n🧹 토큰 정리 리포트 → ${outPath}\n`);
        }
      }
    } else if (json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(''); formatTokenCleanupLines(report).forEach((l) => console.log(l)); console.log('');
    }
    return;
  }
  if (!args.includes('--audit')) {
    emitJsonCliError('사용법: npx atomsystem tokens --audit|--cleanup|--contrast|--rename=<기존>=<새>|--export-figma [--json] [--out=<path>] [--manifest=<path>]');
    console.error('\n❌ 사용법: npx atomsystem tokens --audit|--cleanup|--contrast|--rename=<기존>=<새>|--export-figma [--json] [--out=<path>] [--manifest=<path>]\n');
    process.exitCode = 2;
    return;
  }
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const manifestPath = manifestArg
    ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
    : path.join(process.cwd(), 'atom.manifest.json');
  const malformedFiles = malformedSsotForOwnManifest(process.cwd(), manifestPath);
  if (malformedFiles.length > 0) {
    reportMalformedSsotGate(malformedFiles, 'Token audit was not reported from a stale atom.manifest.json.');
    return;
  }
  const { manifest, errors } = loadAtomManifest(manifestPath);
  if (!manifest) {
    reportManifestLoadFailure(manifestPath, errors);
    return;
  }
  const audit = auditTokenUsage(manifest);
  // Cross-check source references when auditing this project's own
  // manifest, so binding-unused tokens that are live in source (or
  // foundation scale steps) are never read as deletable. An external
  // --manifest has no matching source tree here, so it stays pure.
  const cleanup = path.dirname(manifestPath) === process.cwd()
    ? buildTokenCleanupReport(manifest, collectTokenCleanupSources(process.cwd()))
    : null;
  if (json) {
    console.log(JSON.stringify(cleanup ? {
      ...audit,
      sourceUsedTokens: cleanup.entries.filter((e) => e.classification === 'source-used').map((e) => e.token),
      foundationTokens: cleanup.entries.filter((e) => e.classification === 'palette-foundation').map((e) => e.token),
      trulyUnusedTokens: cleanup.trulyUnused,
    } : audit, null, 2));
  } else {
    console.log(''); formatTokenAuditLines(audit).forEach((l) => console.log(l));
    if (cleanup) formatTokenCleanupLines(cleanup).forEach((l) => console.log(l));
    console.log('');
  }
}
