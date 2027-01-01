import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { findMalformedSsotFiles, loadProjectRegistry, malformedSsotMessage } from '../../lib/services/studioRegistryServer';
import { writeAtomManifest } from '../../lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from '../../lib/services/aiInstructions';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { blockedDestinations, destinationsOutsideProject, installWriteOutsideProject, writeBlockedDestinations } from '../../lib/services/destinationShape';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';
import {
  findSsotReferenceIssues,
  formatSsotReferenceIssueLines,
  hasSsotReferenceIssues,
  ssotReferenceIssuesMessage,
} from '../../lib/services/tokenReferenceAudit';

export { blockedDestinations, destinationsOutsideProject, installWriteOutsideProject, writeBlockedDestinations };

export function getPkgRoot(): string {
  try {
    const startDir = typeof __dirname !== 'undefined'
      ? __dirname
      : path.dirname(fileURLToPath(import.meta.url));
    // This module lives in src/commands/ when run via tsx and is bundled
    // into dist/cli.js when published, so a fixed '..' is wrong in one of
    // the two layouts. Walk up to the nearest package.json instead.
    let dir = startDir;
    for (let i = 0; i < 5; i += 1) {
      if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return path.resolve(startDir, '..');
  } catch {
    return process.cwd();
  }
}

export const PKG_ROOT = getPkgRoot();
export const args = process.argv.slice(2);
export const command = args[0] || 'help';
export const targetName = args[1];

/**
 * Central validation errors (unknown command/flag, bad flag value)
 * printed only to stderr, leaving stdout empty under --json while
 * handler reports emit {ok:false,error} there. An agent appending
 * --json uniformly must get one parseable object even when it
 * mistypes; the human stderr line stays for terminal users.
 */
export function emitJsonCliError(error: string, extra: Record<string, unknown> = {}): void {
  if (args.includes('--json')) {
    console.log(JSON.stringify({ ok: false, error, ...extra }, null, 2));
  }
}

/**
 * `--cwd=<path>` for project commands: doctor/ci/mcp always accepted it
 * (they resolve it themselves), but init/add/recipe/check/theme and the
 * rest rejected it as an unknown flag, so an agent or CI job at a
 * monorepo root could diagnose a subproject yet not initialize or gate
 * it without a shell cd. Applied centrally before dispatch: the command
 * runs as if started in that directory, relative file arguments
 * included. Returns false (exit 2, nothing ran) when the directory does
 * not exist, matching doctor/ci/mcp. Those three are excluded here —
 * they parse --cwd themselves and a chdir first would resolve a
 * relative value twice.
 */
export function applyCwdFlag(): boolean {
  if (['mcp', 'doctor', 'ci', 'postinstall', 'help', '-h', '--help'].includes(command)) return true;
  const cwdArg = args.find((a) => a.startsWith('--cwd='));
  if (!cwdArg) return true;
  const target = path.resolve(cwdArg.slice('--cwd='.length));
  let isDirectory = false;
  try { isDirectory = fs.statSync(target).isDirectory(); } catch { /* missing */ }
  if (!isDirectory) {
    const error = `${command} project directory not found: ${target}`;
    console.error(`\n❌ ${error}`);
    console.error(`  ↳ 사용법: npx atomsystem ${command} --cwd=<existing project directory>\n`);
    emitJsonCliError(error);
    process.exitCode = 2;
    return false;
  }
  process.chdir(target);
  return true;
}

/**
 * Project commands that operate on the whole project. init/skill
 * deliberately create a project where they are run, and
 * refactor/analyze/feedback/release target the caller's own files.
 */
const PROJECT_ROOT_COMMANDS = new Set([
  'add', 'check', 'theme', 'recipe', 'sync', 'manifest', 'instructions',
  'doctor', 'ci', 'studio', 'editor', 'mcp', 'build:tokens', 'compile',
  'plan', 'submit', 'register', 'tokens', 'bundle',
]);

/** Commands whose positional arguments are file paths (plan files, a
 * submit spec), plus the path-valued flags any of them accept. These
 * keep resolving against the caller's directory when the project root
 * is an ancestor: they are absolutized before the chdir. */
const POSITIONAL_PATH_COMMANDS = new Set(['plan', 'submit', 'register']);
const PATH_FLAGS = ['--out=', '--manifest=', '--report=', '--import='];

/**
 * `dev <sub>` groups project commands (sync/theme/submit/…) under one
 * verb; discovery must judge the subcommand, or `dev sync` from a
 * subdirectory recreates the fragment system plain `sync` no longer
 * makes. Returns the effective command and, for `dev`, the index of
 * the subcommand token so path absolutizing never rewrites it.
 */
function effectiveCommand(): { name: string; subIndex: number } {
  if (command !== 'dev') return { name: command, subIndex: -1 };
  const subIndex = args.findIndex((a, i) => i > 0 && !a.startsWith('-'));
  return { name: subIndex >= 0 ? args[subIndex] : command, subIndex };
}

function absolutizePathArgs(start: string, name: string, subIndex: number): void {
  for (let i = 1; i < args.length; i += 1) {
    if (i === subIndex) continue;
    const a = args[i];
    const flag = PATH_FLAGS.find((f) => a.startsWith(f));
    if (flag) {
      const value = a.slice(flag.length);
      if (value && value !== '-' && !path.isAbsolute(value)) {
        args[i] = `${flag}${path.resolve(start, value)}`;
      }
    } else if (POSITIONAL_PATH_COMMANDS.has(name) && !a.startsWith('-') && a !== '-') {
      args[i] = path.resolve(start, a);
    }
  }
}

function isProjectRoot(dir: string): boolean {
  return fs.existsSync(path.join(dir, 'atom.manifest.json'))
    || fs.existsSync(path.join(dir, 'tokens', 'tokens.json'));
}

/**
 * Run from a subdirectory of an initialized project, `add` used to
 * report success while installing a fragment system under
 * src/pages/components/ui that the project root (and its passing
 * `check`) never saw, and theme/recipe refused outright. Like git/npm,
 * resolve the nearest ancestor project root instead. An explicit
 * --cwd always wins, and with no ancestor project the command keeps
 * running in place (add-before-init stays supported).
 */
export function applyProjectRootDiscovery(): void {
  const { name, subIndex } = effectiveCommand();
  if (!PROJECT_ROOT_COMMANDS.has(name)) return;
  if (args.some((a) => a === '--cwd' || a.startsWith('--cwd='))) return;
  const start = process.cwd();
  if (isProjectRoot(start)) return;
  let dir = path.dirname(start);
  while (true) {
    if (isProjectRoot(dir)) {
      absolutizePathArgs(start, name, subIndex);
      process.chdir(dir);
      console.error(`ℹ 프로젝트 루트 ${dir}에서 실행합니다 (하위 폴더에서 실행됨).`);
      return;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}

/** inquirer rejects with ExitPromptError when the user Ctrl+C's (or the
 * stdin closes) at a prompt. That is a cancellation, not a crash: callers
 * report it plainly and exit 130 instead of leaking the raw stack. */
export function isPromptCancellation(err: unknown): boolean {
  return err instanceof Error && err.name === 'ExitPromptError';
}

export function reportPromptCancelled(): void {
  console.error('\n취소했어요. 아무것도 쓰지 않았습니다.\n');
  process.exitCode = 130;
}

/** Project files the system itself owns: the SSOT registry, the
 * generated manifest, and the compiled token CSS. A report/export
 * --out naming one of these used to replace it behind a success exit
 * (`--export-figma --out=tokens/tokens.json` erased palette/theme/
 * components), so writeOutFile refuses them — including a symlink
 * that resolves to one. */
const PROTECTED_OUT_DESTINATIONS = [
  'tokens/tokens.json',
  'atom.manifest.json',
  'css/tokens.css',
  'css/atom-ui.css',
];

function protectedOutDestination(cwd: string, absPath: string): string | null {
  const rel = path.relative(cwd, absPath).split(path.sep).join('/').toLowerCase();
  const direct = PROTECTED_OUT_DESTINATIONS.find((p) => p === rel);
  if (direct) return direct;
  try {
    const real = fs.realpathSync(absPath);
    for (const p of PROTECTED_OUT_DESTINATIONS) {
      try {
        if (fs.realpathSync(path.join(cwd, p)) === real) return p;
      } catch { /* protected file absent */ }
    }
  } catch { /* destination does not exist yet */ }
  return null;
}

/** Write a user-named --out file: refuse (returning the reason) when the
 * destination is a system-owned SSOT/generated file, exists but is not
 * a regular file, or an ancestor is not a directory, instead of
 * crashing with a raw EISDIR/ENOTDIR stack; a missing parent directory
 * is created. Returns null on success. */
export function writeOutFile(cwd: string, absPath: string, content: string): string | null {
  const rel = path.relative(cwd, absPath);
  if (!rel) return `${absPath} exists but is not a regular file`;
  const protectedDest = protectedOutDestination(cwd, absPath);
  if (protectedDest) {
    return `${protectedDest} is the project's SSOT/generated file and cannot be a report/export destination; choose another --out path`;
  }
  const blocked = blockedDestinations(cwd, [rel]);
  if (blocked.length > 0) return blocked.join('; ');
  try {
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf-8');
    return null;
  } catch (err: any) {
    return `${absPath}: ${err.message}`;
  }
}

/** `--out=-` is the stdout convention (mirroring `plan --check -` for
 * stdin): the payload goes to stdout alone so it can be piped onward,
 * instead of creating a file literally named `-` in the cwd. Callers
 * must keep human summaries off stdout in that case. Returns the error
 * reason like writeOutFile, or null on success. */
export function isStdoutOut(outValue: string): boolean {
  return outValue === '-';
}

/** Read all of stdin as text for a `-` file argument (mirroring
 * `plan --check -`), so generated JSON can be piped straight in instead
 * of written to a temp file first. Throws with a pipe example when stdin
 * is a terminal, where reading would block waiting for typed input. */
export function readStdinText(example: string): string {
  if (process.stdin.isTTY) {
    throw new Error(`stdin이 터미널입니다 — JSON을 파이프로 전달하세요 (예: ${example})`);
  }
  return decodeAuthoredText(fs.readFileSync(0));
}

export function writeOutTarget(cwd: string, outValue: string, content: string): string | null {
  if (isStdoutOut(outValue)) {
    process.stdout.write(content.endsWith('\n') ? content : content + '\n');
    return null;
  }
  return writeOutFile(cwd, path.resolve(cwd, outValue), content);
}

export function copyFileSafe(src: string, dest: string, label: string, opts: { keepExisting?: boolean; seedEmpty?: boolean } = {}): boolean {
  const targetDir = path.dirname(dest);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  // Installed files belong to the user (they edit the copies in place).
  // Never silently overwrite one; --force is the explicit opt-in. An
  // empty/whitespace-only guide has nothing to preserve, though: keeping
  // it meant init/skill install upserted only the generated registry
  // block and every agent missed the preset rules while checks passed.
  const emptyExisting =
    opts.seedEmpty &&
    fs.existsSync(dest) &&
    fs.statSync(dest).isFile() &&
    decodeAuthoredText(fs.readFileSync(dest)).trim() === '';
  if (opts.keepExisting && fs.existsSync(dest) && !emptyExisting) {
    console.log(`  ↷ ${label} -> ${path.relative(process.cwd(), dest)} (already exists, kept your file; use --force to overwrite)`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`  ✓ ${label} -> ${path.relative(process.cwd(), dest)}`);
  return true;
}

/** Every destination refreshManifest rewrites: the manifest plus each
 * AI guide that already exists (missing guides are not created, and
 * blockedDestinations treats missing as fine). Callers that write
 * their own files first (add, build:tokens, recipe) must include
 * these in their pre-write blockedDestinations check, or a directory
 * at one of them crashes with a raw EISDIR stack after the caller's
 * own writes already landed. */
export const REFRESH_MANIFEST_DESTINATIONS: string[] = [
  'atom.manifest.json',
  ...Object.values(AI_INSTRUCTION_TARGETS),
];

/** Writers that regenerate atom.manifest.json (add, recipe --apply,
 * init, skill install) load the registry with a baseline fallback, so
 * a malformed SSOT would silently drop the user's custom tokens from
 * the manifest and AI guides behind a success message. Refuse before
 * writing anything; the broken file stays recoverable. Returns true
 * when the caller must stop (exit code 2 already set). */
export function refuseMalformedSsot(cwd: string, detail: string): boolean {
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length === 0) return false;
  console.error(`\n❌ ${malformedSsotMessage(malformedFiles)}`);
  console.error(`   ${detail}\n`);
  process.exitCode = 2;
  return true;
}

/**
 * Same writers, unresolved references: regenerating the manifest
 * around a typo'd alias wrote the phantom token id into tokens.ids
 * and the AI guides, behind a success message. Refuse before writing
 * anything. Returns true when the caller must stop (exit code 2 set).
 */
export function refuseUnresolvedSsot(cwd: string, detail: string): boolean {
  const issues = findSsotReferenceIssues(cwd);
  if (!hasSsotReferenceIssues(issues)) return false;
  console.error(`\n❌ ${ssotReferenceIssuesMessage(issues)}`);
  formatSsotReferenceIssueLines(issues).slice(0, 10).forEach((line) => console.error(`  - ${line}`));
  const total = issues.unresolved.length + (issues.unknownActiveTheme ? 1 : 0) + issues.divergence.length;
  if (total > 10) console.error(`  - … 외 ${total - 10}건`);
  console.error(`   ${detail}\n`);
  process.exitCode = 2;
  return true;
}

export function refreshManifest(cwd: string, port?: number, tailwind?: boolean): { manifest: AtomManifest; templateErrors: string[]; specErrors: Array<{ file: string; errors: string[] }>; instructionsUpdated: string[] } {
  // Safety net for callers without a pre-check: never regenerate the
  // manifest/guides around unresolved references (phantom token ids).
  const referenceIssues = findSsotReferenceIssues(cwd);
  if (hasSsotReferenceIssues(referenceIssues)) {
    throw new Error(
      `${ssotReferenceIssuesMessage(referenceIssues)} — ${formatSsotReferenceIssueLines(referenceIssues).slice(0, 3).join('; ')}. ` +
      'tokens/tokens.json의 참조를 고친 뒤 다시 실행하세요. atom.manifest.json was not regenerated.',
    );
  }
  // Regenerating the manifest/guides must never follow a symlink out
  // of the project (studio/MCP already refuse); callers pre-check the
  // same destinations so their own writes do not land first.
  const outside = destinationsOutsideProject(cwd, REFRESH_MANIFEST_DESTINATIONS);
  if (outside.length > 0) {
    throw new Error(`Cannot regenerate manifest/AI instructions; blocked destination(s): ${outside.join('; ')}. Nothing was written.`);
  }
  const { registry, specErrors } = loadProjectRegistry(cwd);
  const result = writeAtomManifest(cwd, registry, { ...(port ? { port } : {}), ...(tailwind !== undefined ? { tailwind } : {}) });
  console.log(`  ✓ Manifest (atom.manifest.json) -> ${result.relPath}`);
  result.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
  specErrors.forEach((e) =>
    e.errors.forEach((err) => console.log(`  ⚠ Invalid spec ${e.file}: ${err}`))
  );
  // The generated AI instruction block embeds the manifest hash, so any
  // manifest rewrite (add, block add, token build) stales it. Refresh the
  // instruction files that already exist in the same step, otherwise the
  // documented init -> add -> check flow fails its own check. Missing
  // files are not created here; init seeds them explicitly.
  const updated = refreshAiInstructions(
    result.manifest,
    (file) => {
      const abs = path.join(cwd, file);
      return fs.existsSync(abs) ? decodeAuthoredText(fs.readFileSync(abs)) : null;
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content),
  ).filter((status) => status.updated);
  updated.forEach((status) => console.log(`  ✓ AI Instructions (${status.file}) -> regenerated block`));
  return { manifest: result.manifest, templateErrors: result.templateErrors, specErrors, instructionsUpdated: updated.map((status) => status.file) };
}

/**
 * A regenerated manifest drops malformed templates and invalid
 * *.atom.json specs. `manifest`/`sync` exit 1 for that; the other
 * writers going through refreshManifest (add, recipe --apply, init,
 * build:tokens) used to exit 0 behind a success message, so the
 * dropped template/component vanished silently. CLI callers pass the
 * refresh result here so the verdict matches; MCP install reports the
 * errors in its result instead of touching the server's exit code.
 */
export function failOnRegistryErrors(result: {
  templateErrors: string[];
  specErrors: Array<{ file: string; errors: string[] }>;
}): void {
  if (result.templateErrors.length > 0 || result.specErrors.length > 0) {
    process.exitCode = 1;
  }
}

/**
 * Warning line for a refresh that dropped templates/specs, or null
 * when clean. Callers print this INSTEAD of their success banner:
 * exit 1 behind "✅ 적용 완료" still read as success to anyone (or any
 * agent) scanning stdout, and recipe's next step pointed at
 * `plan --code` on the very template that had just been dropped.
 */
export function registryErrorWarning(result: {
  templateErrors: string[];
  specErrors: Array<{ file: string; errors: string[] }>;
}): string | null {
  const count = result.templateErrors.length
    + result.specErrors.reduce((n, s) => n + s.errors.length, 0);
  if (count === 0) return null;
  return `⚠ 검증 오류 ${count}건 — 위 템플릿/스펙이 manifest에서 제외됐습니다. 오류를 고친 뒤 다시 실행하세요 (npx atomsystem check).`;
}

/** Closest registered name by edit distance, for actionable "did you mean" errors. */
export function suggestSimilar(input: string, candidates: string[]): string | null {
  const dist = (a: string, b: string): number => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1] + (a[i-1]===b[j-1]?0:1));
    return dp[a.length][b.length];
  };
  let best: string | null = null; let bestD = Infinity;
  for (const c of candidates) { const d = dist(input, c); if (d < bestD) { bestD = d; best = c; } }
  // A suggestion must be closer than half the typed name: "tag" used to
  // suggest "nav" (distance 2 of 3 letters), which sends the user to a
  // component they never asked for.
  return best !== null && bestD <= Math.max(1, Math.floor(input.length / 3)) && bestD * 2 < input.length
    ? best
    : null;
}

/**
 * Unknown names must fail loudly with the canonical name, like `add buton`
 * already does. Silently printing help with exit 0 made typos (`ad`,
 * `chek`) look successful to users, scripts, and AI agents alike.
 */
export function unknownNameError(kind: string, name: string, candidates: string[], usage: string) {
  const near = nearestName(name, candidates);
  console.error(`\n❌ Unknown ${kind} "${name}".${near ? ` Did you mean "${near}"?` : ''}`);
  console.error(`  ↳ ${usage}\n`);
  emitJsonCliError(
    `Unknown ${kind} "${name}".${near ? ` Did you mean "${near}"?` : ''}`,
    near ? { suggestion: near } : {},
  );
  process.exitCode = 2;
}
