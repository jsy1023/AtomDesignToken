import fs from 'fs';
import path from 'path';
import { measureBundle, formatBundleLines } from '../../lib/services/bundleSize';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';
import { args, emitJsonCliError } from './context';
import { loadAtomManifest, malformedSsotForOwnManifest, reportMalformedSsotGate, reportManifestLoadFailure, reportSpecErrorGate, reportUnresolvedSsotGate, specErrorsForOwnManifest, unresolvedSsotForOwnManifest } from './manifestFile';
import { hasSsotReferenceIssues } from '../../lib/services/tokenReferenceAudit';

/** `atomsystem bundle [--json] [--budget=<gzipKB>] [--manifest=<path>]` */
export function handleBundle() {
  const json = args.includes('--json');
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const budgetArg = args.find((a) => a.startsWith('--budget='));
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  const budgetKb = budgetArg ? Number(budgetArg.slice('--budget='.length)) : null;
  if (budgetKb !== null && (!Number.isFinite(budgetKb) || budgetKb <= 0)) {
    emitJsonCliError(`--budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=50)`);
    console.error(`\n❌ --budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=50)\n`);
    process.exitCode = 2;
    return;
  }
  const malformedFiles = malformedSsotForOwnManifest(cwd, manifestPath);
  if (malformedFiles.length > 0) {
    reportMalformedSsotGate(malformedFiles, 'Bundle was not measured from a stale atom.manifest.json.');
    return;
  }
  const referenceIssues = unresolvedSsotForOwnManifest(cwd, manifestPath);
  if (hasSsotReferenceIssues(referenceIssues)) {
    reportUnresolvedSsotGate(referenceIssues, 'Bundle was not measured from a manifest derived from unresolved token references.');
    return;
  }
  const specErrors = specErrorsForOwnManifest(cwd, manifestPath);
  if (specErrors.length > 0) {
    reportSpecErrorGate(specErrors, 'Bundle was not measured from a registry check/doctor refuse; a --budget gate must not pass past a component that cannot build.');
    return;
  }
  const { manifest, errors } = loadAtomManifest(manifestPath);
  if (!manifest) {
    reportManifestLoadFailure(manifestPath, errors);
    return;
  }
  const files: Array<{ id: string; path: string; source: string }> = [];
  // A component the manifest marks installed must be measured: silently
  // skipping its missing (or non-file) sourcePath undercounts the total
  // and a --budget gate passes on bytes that were never measured. Only
  // not-installed components may be absent. A directory at sourcePath
  // used to crash with a raw EISDIR stack instead of naming the path.
  const unmeasurable: string[] = [];
  for (const c of manifest.components as Array<{ id: string; installed?: boolean; sourcePath?: string | null }>) {
    if (!c.sourcePath) {
      if (c.installed) unmeasurable.push(`${c.id} (sourcePath 없음)`);
      continue;
    }
    const file = path.join(cwd, c.sourcePath);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (c.installed) unmeasurable.push(`${c.id} (${c.sourcePath})`);
      continue;
    }
    try {
      files.push({ id: c.id, path: c.sourcePath, source: decodeAuthoredText(fs.readFileSync(file)) });
    } catch {
      unmeasurable.push(`${c.id} (${c.sourcePath})`);
    }
  }
  if (unmeasurable.length > 0) {
    emitJsonCliError(`manifest에 설치됨으로 적힌 컴포넌트 파일을 측정할 수 없습니다: ${unmeasurable.join(', ')}`, { unmeasurable });
    console.error(`\n❌ manifest에 설치됨으로 적힌 컴포넌트 파일을 측정할 수 없습니다: ${unmeasurable.join(', ')}`);
    console.error('   누락된 채로 합계를 내면 예산 게이트가 실제보다 작게 통과합니다. 파일을 복원하거나 `npx atomsystem add <component>`로 다시 설치하고, manifest가 낡았으면 `npx atomsystem manifest`로 재생성하세요.\n');
    process.exitCode = 2;
    return;
  }
  const report = measureBundle(files);
  if (json) console.log(JSON.stringify(report, null, 2));
  else { console.log(''); formatBundleLines(report).forEach((l) => console.log(l)); console.log(''); }
  // Measuring nothing must not pass a budget gate: in a consumer project
  // whose components were never installed (or whose manifest was copied
  // alone) every sourcePath is missing, so the total is a vacuous 0KB and
  // `bundle --budget=30` in CI would succeed without checking anything.
  if (files.length === 0) {
    console.error('❌ 측정할 컴포넌트 파일이 없습니다. manifest의 sourcePath에 파일이 하나도 없어 0KB로 통과시키지 않습니다. `atomsystem add <component>`로 설치했는지, --manifest 경로가 맞는지 확인하세요.');
    process.exitCode = 2;
    return;
  }
  if (budgetKb !== null) {
    if (report.totalGzipBytes > budgetKb * 1024) {
      console.error(`❌ gzip 합계 ${(report.totalGzipBytes / 1024).toFixed(1)}KB가 예산 ${budgetKb}KB를 초과합니다.`);
      process.exitCode = 1;
    }
  }
}
