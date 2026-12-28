import fs from 'fs';
import path from 'path';
import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { checkManifestDrift } from '../../lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, aiInstructionsInSync } from '../../lib/services/aiInstructions';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { REQUIRED_RELEASE_DOCS, evaluateReleaseReadiness, formatReleaseLines } from '../../lib/services/releaseChecklist';
import { formatJudgmentLines, parseJudgments, summarizeJudgments } from '../../lib/services/judgmentFeedback';
import { generateMigrationGuide, parseChangelog, parseMigrationRange } from '../../lib/services/migrationGuide';
import { PKG_ROOT, args, emitJsonCliError, isStdoutOut, readStdinText, writeOutTarget } from './context';
import { decodeAuthoredText, parseJsonStrict, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

/**
 * `atomsystem release --check [--json]` — readiness gates, never publishes.
 * `atomsystem release --migration=<from>..<to> [--out=<md>]` — migration
 * guide generated from CHANGELOG.md (to may be `unreleased`).
 */
export function handleRelease() {
  const cwd = process.cwd();
  const read = (rel: string) => { try { return decodeAuthoredText(fs.readFileSync(path.join(cwd, rel))); } catch { return ''; } };
  const migrationArg = args.find((a) => a.startsWith('--migration='));
  if (migrationArg) {
    // --json reports the guide as one object on stdout (errors as
    // {ok:false,error}), same contract as tokens --cleanup --json;
    // --out=- --json would mix markdown and JSON on stdout, so it is
    // a usage error like plan --fix --out=- --json.
    const json = args.includes('--json');
    const range = parseMigrationRange(migrationArg.slice('--migration='.length));
    if ('error' in range) {
      console.error(`\n❌ ${range.error}`);
      console.error('  ↳ 사용법: npx atomsystem release --migration=<from>..<to> [--out=<md>] [--json] (예: --migration=0.19.0..unreleased)\n');
      emitJsonCliError(range.error);
      process.exitCode = 2;
      return;
    }
    const { from, to } = range;
    // The migration guide describes atomsystem version changes, so it must
    // come from the installed package's CHANGELOG — never the consumer
    // project's own CHANGELOG.md (which either does not exist, exit 2, or
    // silently produces a guide from the app's release notes).
    let changelog = '';
    try { changelog = fs.readFileSync(path.join(PKG_ROOT, 'CHANGELOG.md'), 'utf-8'); } catch { /* reported below */ }
    if (!changelog) {
      console.error('\n❌ 패키지의 CHANGELOG.md를 읽을 수 없습니다. atomsystem을 다시 설치해 보세요.\n');
      emitJsonCliError('패키지의 CHANGELOG.md를 읽을 수 없습니다. atomsystem을 다시 설치해 보세요.');
      process.exitCode = 2;
      return;
    }
    const guide = generateMigrationGuide(changelog, { from, to });
    if (guide.sections.length === 0) {
      // A well-formed forward range that crosses no recorded release
      // (typo'd version, or a gap like 0.20.0..0.21.0) must not report
      // "breaking 후보 없음" as success — that is the false reassurance
      // parseMigrationRange already rejects malformed ranges for.
      const known = parseChangelog(changelog).map((s) => s.version).join(', ');
      const error = `--migration=${from}..${to} 구간에 CHANGELOG 릴리스가 없습니다. 버전을 확인하세요 (기록된 버전: ${known})`;
      console.error(`\n❌ ${error}`);
      console.error('  ↳ 사용법: npx atomsystem release --migration=<from>..<to> [--out=<md>] [--json] (예: --migration=0.19.0..unreleased)\n');
      emitJsonCliError(error);
      process.exitCode = 2;
      return;
    }
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outValue = outArg.slice('--out='.length);
      if (json && isStdoutOut(outValue)) {
        console.error('\n❌ --out=- (stdout markdown) and --json cannot both write to stdout. Use --out=<file> --json for a JSON report, or drop --json to stream the guide.\n');
        emitJsonCliError('--out=- (stdout markdown) and --json cannot both write to stdout. Use --out=<file> --json for a JSON report, or drop --json to stream the guide.');
        process.exitCode = 2;
        return;
      }
      const writeError = writeOutTarget(cwd, outValue, guide.markdown);
      if (writeError) {
        console.error(`\n❌ 마이그레이션 가이드를 쓸 수 없습니다: ${writeError}\n`);
        emitJsonCliError(`마이그레이션 가이드를 쓸 수 없습니다: ${writeError}`);
        process.exitCode = 2;
        return;
      }
      if (!isStdoutOut(outValue)) {
        const line = `\n🧭 마이그레이션 가이드 v${guide.from} → ${guide.to} → ${path.resolve(cwd, outValue)} (breaking 후보 ${guide.breaking.length}건)\n`;
        if (json) {
          console.error(line);
          console.log(JSON.stringify({ ok: true, out: path.resolve(cwd, outValue), from: guide.from, to: guide.to, breaking: guide.breaking, sections: guide.sections }, null, 2));
        } else console.log(line);
      }
    } else if (json) {
      console.log(JSON.stringify({ ok: true, from: guide.from, to: guide.to, breaking: guide.breaking, sections: guide.sections, markdown: guide.markdown }, null, 2));
    } else {
      console.log(guide.markdown);
    }
    return;
  }
  let pkg: any = {};
  try { pkg = JSON.parse(stripUtf8Bom(read('package.json'))); } catch { /* gate reports it */ }
  const version = typeof pkg.version === 'string' ? pkg.version : null;
  const srcVersion = read('lib/version.ts').match(/ATOM_VERSION\s*=\s*'([^']+)'/)?.[1] ?? null;
  const changelog = read('CHANGELOG.md');
  const { registry } = loadProjectRegistry(cwd);
  const drift = checkManifestDrift(cwd, registry);
  let manifest: AtomManifest | null = null;
  try { manifest = parseJsonStrict(read('atom.manifest.json')) as AtomManifest; } catch { /* gate reports it */ }
  const instructionsInSync = !!manifest && Object.values(AI_INSTRUCTION_TARGETS).every((rel) => {
    const content = read(rel);
    return content !== '' && aiInstructionsInSync(content, manifest as AtomManifest);
  });
  const docsPresent = REQUIRED_RELEASE_DOCS.filter((d) => fs.existsSync(path.join(cwd, d)));
  const docsMissing = REQUIRED_RELEASE_DOCS.filter((d) => !docsPresent.includes(d));
  let testFileCount = 0;
  try { testFileCount = fs.readdirSync(path.join(cwd, 'tests')).filter((f) => f.endsWith('.test.ts')).length; } catch { /* 0 */ }
  const report = evaluateReleaseReadiness({
    packageVersion: version,
    sourceVersion: srcVersion,
    changelogHasVersion: !!version && changelog.includes(version),
    changelogHasUnreleased: /unreleased/i.test(changelog),
    manifestInSync: drift.ok,
    instructionsInSync,
    docsPresent,
    docsMissing,
    testScriptPresent: !!pkg.scripts?.test,
    testFileCount,
    publishFilesIncludePostinstall: Array.isArray(pkg.files) && pkg.files.includes('scripts/postinstall.mjs'),
  });
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else formatReleaseLines(report).forEach((l) => console.log(l));
  if (!report.ready) process.exitCode = 1;
}

/**
 * `atomsystem feedback --report <judgments.json> [--threshold=<n>] [--json]`
 *
 * Aggregates human approve/reject judgments (with reasons) into
 * rule-improvement proposals. Proposals are reported, never auto-applied.
 */
export function handleFeedback() {
  // Both `--report <file>` and `--report=<file>` (the equals form every
  // other value flag accepts); `-` reads the judgments JSON from stdin
  // so CI/AI can pipe it in, like `plan --check -`.
  const reportEq = args.find((a) => a.startsWith('--report='));
  const reportIdx = args.indexOf('--report');
  const file = reportEq
    ? reportEq.slice('--report='.length)
    : reportIdx >= 0 ? args[reportIdx + 1] : undefined;
  if (!file) {
    emitJsonCliError('사용법: npx atomsystem feedback --report <judgments.json|-> [--threshold=<n>] [--json]');
    console.error('\n❌ 사용법: npx atomsystem feedback --report <judgments.json|-> [--threshold=<n>] [--json]\n');
    process.exitCode = 2;
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripUtf8Bom(
      file === '-'
        ? readStdinText('cat judgments.json | npx atomsystem feedback --report -')
        : decodeAuthoredText(fs.readFileSync(path.resolve(process.cwd(), file))),
    ));
  } catch (err) {
    emitJsonCliError(file === '-'
      ? `stdin에서 판정 JSON을 읽을 수 없습니다: ${err instanceof Error ? err.message : String(err)}`
      : `판정 파일을 읽을 수 없습니다: ${file}`);
    console.error(file === '-'
      ? `\n❌ stdin에서 판정 JSON을 읽을 수 없습니다: ${err instanceof Error ? err.message : String(err)}\n`
      : `\n❌ 판정 파일을 읽을 수 없습니다: ${file}\n`);
    process.exitCode = 2;
    return;
  }
  const { judgments, errors } = parseJudgments(parsed);
  if (errors.length > 0) {
    emitJsonCliError(errors.join('; '), { errors });
    errors.forEach((e) => console.error(`❌ ${e}`));
    process.exitCode = 2;
    return;
  }
  const thresholdArg = args.find((a) => a.startsWith('--threshold='));
  const threshold = thresholdArg ? Number(thresholdArg.slice('--threshold='.length)) : undefined;
  const report = summarizeJudgments(judgments, { threshold });
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else { console.log(''); formatJudgmentLines(report).forEach((l) => console.log(l)); console.log(''); }
}
