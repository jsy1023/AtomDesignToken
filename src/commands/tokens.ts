import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '../tokenCompiler';
import { writeBundledCssAssets } from '../../lib/services/cssBundleWriter';
import { auditTokenUsage, formatTokenAuditLines } from '../../lib/services/tokenAudit';
import { buildTokenCleanupReport, collectTokenCleanupSources, formatTokenCleanupLines, renderTokenCleanupMarkdown } from '../../lib/services/tokenCleanup';
import { formatTokenRenameLines, planTokenRename } from '../../lib/services/tokenRename';
import { auditTokenContrast, formatContrastLines, primaryContrastOptions, formatPrimaryContrastOptions } from '../../lib/services/tokenContrast';
import { exportFigmaVariables } from '../../lib/services/figmaVariablesExport';
import { isUnifiedTokensDocument, type UnifiedTokensDocument } from '../../lib/tokens';
import { REFRESH_MANIFEST_DESTINATIONS, args, blockedDestinations, refreshManifest, writeOutFile } from './context';
import { loadAtomManifest, reportManifestLoadFailure } from './manifestFile';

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

export function handleBuildTokens() {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    process.exitCode = 2;
    return;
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
    return;
  }

  try {
    const tokens = readSsotTokens();
    const css = compileTokensToCss(tokens);
    writeBundledCssAssets(cwd, css);
    refreshManifest(cwd);
    console.log(`\n✨ Successfully compiled tokens to ${path.relative(cwd, cssPath)}!\n`);
  } catch (err: any) {
    console.error(`\n❌ Failed to compile tokens: ${err.message}\n`);
    process.exitCode = 2;
  }
}

/** `atomsystem tokens --audit [--json] [--manifest=<path>]` */
export function handleTokens() {
  const json = args.includes('--json');
  if (args.includes('--export-figma')) {
    try {
      const ssot = readSsotTokens();
      const exported = exportFigmaVariables(ssot);
      const outArg = args.find((a) => a.startsWith('--out='));
      const payload = JSON.stringify(exported, null, 2) + '\n';
      if (outArg) {
        const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
        const writeError = writeOutFile(process.cwd(), outPath, payload);
        if (writeError) {
          console.error(`\n❌ Figma variables를 쓸 수 없습니다: ${writeError}\n`);
          process.exitCode = 2;
          return;
        }
        console.log(`\n🎨 Figma variables (DTCG) ${exported.exported.length}개 → ${outPath}\n`);
      } else {
        console.log(payload);
      }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast-options')) {
    try {
      const tokens = readSsotTokens();
      const opts = primaryContrastOptions(tokens);
      if (json) console.log(JSON.stringify(opts, null, 2));
      else { console.log(''); formatPrimaryContrastOptions(opts).forEach((l) => console.log(l)); console.log(''); }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast')) {
    try {
      const tokens = readSsotTokens();
      const pairs = auditTokenContrast(tokens);
      if (json) console.log(JSON.stringify(pairs, null, 2));
      else { console.log(''); formatContrastLines(pairs).forEach((l) => console.log(l)); console.log(''); }
      if (pairs.some((p) => !p.aa)) process.exitCode = 1;
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  const renameArg = args.find((a) => a.startsWith('--rename='));
  if (renameArg) {
    const [oldId, newId] = renameArg.slice('--rename='.length).split('=');
    if (!oldId || !newId) {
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
    const { manifest, errors } = loadAtomManifest(manifestPath);
    if (!manifest) {
      reportManifestLoadFailure(manifestPath, errors);
      return;
    }
    const sources = collectTokenCleanupSources(process.cwd());
    const report = buildTokenCleanupReport(manifest, sources);
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
      const writeError = writeOutFile(process.cwd(), outPath, renderTokenCleanupMarkdown(report));
      if (writeError) {
        console.error(`\n❌ 토큰 정리 리포트를 쓸 수 없습니다: ${writeError}\n`);
        process.exitCode = 2;
        return;
      }
      console.log(`\n🧹 토큰 정리 리포트 → ${outPath}\n`);
    } else if (json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(''); formatTokenCleanupLines(report).forEach((l) => console.log(l)); console.log('');
    }
    return;
  }
  if (!args.includes('--audit')) {
    console.error('\n❌ 사용법: npx atomsystem tokens --audit|--cleanup|--contrast|--rename=<기존>=<새>|--export-figma [--json] [--out=<path>] [--manifest=<path>]\n');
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
