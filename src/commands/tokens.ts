import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '../tokenCompiler';
import { writeBundledCssAssets } from '../../lib/services/cssBundleWriter';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { auditTokenUsage, formatTokenAuditLines } from '../../lib/services/tokenAudit';
import { buildTokenCleanupReport, formatTokenCleanupLines, renderTokenCleanupMarkdown } from '../../lib/services/tokenCleanup';
import { formatTokenRenameLines, planTokenRename } from '../../lib/services/tokenRename';
import { auditTokenContrast, formatContrastLines, primaryContrastOptions, formatPrimaryContrastOptions } from '../../lib/services/tokenContrast';
import { exportFigmaVariables } from '../../lib/services/figmaVariablesExport';
import { args, refreshManifest } from './context';

export function handleBuildTokens() {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    process.exitCode = 2;
    return;
  }

  try {
    const tokens = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
    const css = compileTokensToCss(tokens);
    writeBundledCssAssets(cwd, css);
    refreshManifest(cwd);
    console.log(`\n✨ Successfully compiled tokens to ${path.relative(cwd, cssPath)}!\n`);
  } catch (err: any) {
    console.error(`\n❌ Failed to compile tokens: ${err.message}\n`);
  }
}

/** `atomsystem tokens --audit [--json] [--manifest=<path>]` */
export function handleTokens() {
  const json = args.includes('--json');
  if (args.includes('--export-figma')) {
    try {
      const ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
      const exported = exportFigmaVariables(ssot);
      const outArg = args.find((a) => a.startsWith('--out='));
      const payload = JSON.stringify(exported, null, 2) + '\n';
      if (outArg) {
        const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
        fs.writeFileSync(outPath, payload, 'utf-8');
        console.log(`\n🎨 Figma variables (DTCG) ${exported.exported.length}개 → ${outPath}\n`);
      } else {
        console.log(payload);
      }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast-options')) {
    try {
      const tokens = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
      const opts = primaryContrastOptions(tokens);
      if (json) console.log(JSON.stringify(opts, null, 2));
      else { console.log(''); formatPrimaryContrastOptions(opts).forEach((l) => console.log(l)); console.log(''); }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast')) {
    try {
      const tokens = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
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
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
      let ssot: unknown = null;
      try { ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')); } catch { /* SSOT optional for impact */ }
      const impact = planTokenRename(manifest, ssot, oldId, newId);
      if (json) console.log(JSON.stringify(impact, null, 2));
      else { console.log(''); formatTokenRenameLines(impact).forEach((l) => console.log(l)); console.log(''); }
      if (!impact.safe) process.exitCode = 1;
    } catch {
      console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
      console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
      process.exitCode = 2;
    }
    return;
  }
  if (args.includes('--cleanup')) {
    const manifestArg = args.find((a) => a.startsWith('--manifest='));
    const manifestPath = manifestArg
      ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
      : path.join(process.cwd(), 'atom.manifest.json');
    let manifest: AtomManifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
    } catch {
      console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
      console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
      process.exitCode = 2;
      return;
    }
    // Scan hand-written source for var(--atom-*) references. Generated
    // bundles (css/atom-ui.css, css/tokens.css) define every token, so
    // they must not count as usage.
    const sources: Array<{ path: string; text: string }> = [];
    const scanDirs = ['css/base', 'components', 'app', 'lib', 'src'];
    const walk = (dir: string) => {
      let entries: fs.Dirent[] = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(css|ts|tsx)$/.test(entry.name)) {
          sources.push({ path: path.relative(process.cwd(), full), text: fs.readFileSync(full, 'utf-8') });
        }
      }
    };
    for (const dir of scanDirs) walk(path.join(process.cwd(), dir));
    const report = buildTokenCleanupReport(manifest, sources);
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
      fs.writeFileSync(outPath, renderTokenCleanupMarkdown(report), 'utf-8');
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
  let manifest: AtomManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
  } catch {
    console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
    console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
    process.exitCode = 2;
    return;
  }
  const audit = auditTokenUsage(manifest);
  if (json) console.log(JSON.stringify(audit, null, 2));
  else { console.log(''); formatTokenAuditLines(audit).forEach((l) => console.log(l)); console.log(''); }
}
