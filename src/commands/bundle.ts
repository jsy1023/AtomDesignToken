import fs from 'fs';
import path from 'path';
import { measureBundle, formatBundleLines } from '../../lib/services/bundleSize';
import { args } from './context';
import { loadAtomManifest, reportManifestLoadFailure } from './manifestFile';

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
    console.error(`\n❌ --budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=50)\n`);
    process.exitCode = 2;
    return;
  }
  const { manifest, errors } = loadAtomManifest(manifestPath);
  if (!manifest) {
    reportManifestLoadFailure(manifestPath, errors);
    return;
  }
  const files: Array<{ id: string; path: string; source: string }> = [];
  for (const c of manifest.components as Array<{ id: string; sourcePath?: string | null }>) {
    if (!c.sourcePath) continue;
    const file = path.join(cwd, c.sourcePath);
    if (fs.existsSync(file)) files.push({ id: c.id, path: c.sourcePath, source: fs.readFileSync(file, 'utf-8') });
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
