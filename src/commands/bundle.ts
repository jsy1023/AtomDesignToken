import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { measureBundle, formatBundleLines } from '../../lib/services/bundleSize';
import { args } from './context';

/** `atomsystem bundle [--json] [--budget=<gzipKB>] [--manifest=<path>]` */
export function handleBundle() {
  const json = args.includes('--json');
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const budgetArg = args.find((a) => a.startsWith('--budget='));
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  let manifest: AtomManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
  } catch {
    console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
    console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
    process.exitCode = 2;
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
  if (budgetArg) {
    const budgetKb = Number(budgetArg.slice('--budget='.length));
    if (!Number.isFinite(budgetKb) || budgetKb <= 0) { console.error(`\n❌ --budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=50)\n`); process.exitCode = 2; return; }
    if (report.totalGzipBytes > budgetKb * 1024) {
      console.error(`❌ gzip 합계 ${(report.totalGzipBytes / 1024).toFixed(1)}KB가 예산 ${budgetKb}KB를 초과합니다.`);
      process.exitCode = 1;
    }
  }
}
