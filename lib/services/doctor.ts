import fs from 'fs';
import path from 'path';
import { AI_INSTRUCTION_TARGETS, aiInstructionsStatus, refreshAiInstructions, renderAiInstructions, upsertAiInstructions } from './aiInstructions';
import { checkManifestDrift, readAtomManifest, writeAtomManifest } from './atomManifest';
import { COMPONENT_DEPS, COMPONENT_MAP, siblingComponentImports, supportModuleImports } from './componentDeps';
import { loadProjectRegistry } from './studioRegistryServer';
import { auditTokenContrast } from './tokenContrast';
import { isUnifiedTokensDocument } from '../tokens';

/**
 * `atomsystem doctor [--fix] [--json] [--cwd=<path>]` self-diagnosis.
 *
 * Six checks over the installed project (not the package): SSOT/CSS
 * presence and global-CSS link, tsconfig `@/*` alias, manifest + AI
 * instruction drift, `.mcp.json` wiring, installed-component dependency
 * completeness, and WCAG AA token contrast. Read-only by default;
 * `--fix` applies only the safe, mechanical repairs (copy missing
 * SSOT/CSS from the package, link global CSS, add the alias, regenerate
 * manifest/instructions, merge `.mcp.json`, install missing dependency
 * components) and then re-runs every check so the report reflects the
 * post-fix state. Contrast failures are never auto-fixed: fill colors
 * are a design decision, so doctor only reports them.
 *
 * Side-effecting helpers that live in the CLI layer (component install,
 * CSS linker, MCP config writer) are injected by the command so this
 * core stays reusable from the local studio.
 */

export type DoctorStatus = 'pass' | 'warn' | 'fail';

export interface DoctorCheck {
  id: 'tokens-css' | 'tsconfig-alias' | 'manifest-drift' | 'mcp-config' | 'component-deps' | 'contrast';
  label: string;
  status: DoctorStatus;
  detail: string;
  /** Command or action that resolves the problem, when not passing. */
  hint?: string;
  /** True when `--fix` can repair this check mechanically. */
  fixable: boolean;
}

export interface DoctorReport {
  cwd: string;
  ok: boolean;
  checks: DoctorCheck[];
  summary: { pass: number; warn: number; fail: number };
  /** Repairs applied by `--fix`, in application order. */
  fixed: string[];
}

export interface DoctorFixers {
  /** Package root to copy missing tokens/tokens.json + css/atom-ui.css from. */
  pkgRoot: string;
  /** Link css/atom-ui.css into the project's global CSS (src/cssLinker). */
  linkCss: (cwd: string) => { updatedFiles: string[]; alreadyLinkedFiles: string[]; foundCssFiles: string[] };
  /** Create/merge .mcp.json with the atomsystem server entry. */
  writeMcpConfig: (cwd: string) => { path: string; created: boolean };
  /** Install one registered component (with its deps) into components/ui. */
  installComponent: (cwd: string, id: string) => unknown;
}

const GLOBAL_CSS_CANDIDATES = [
  'app/globals.css', 'src/app/globals.css', 'app/global.css', 'src/app/global.css',
  'src/index.css', 'src/styles/globals.css', 'styles/globals.css', 'src/globals.css',
  'src/App.css', 'app/layout.css',
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type PathShape = 'missing' | 'file' | 'directory' | 'other';

function shapeOf(cwd: string, rel: string): PathShape {
  const abs = path.join(cwd, rel);
  try {
    fs.lstatSync(abs);
  } catch {
    return 'missing';
  }
  try {
    const stat = fs.statSync(abs); // follows symlinks; broken links throw
    return stat.isFile() ? 'file' : stat.isDirectory() ? 'directory' : 'other';
  } catch {
    return 'other';
  }
}

/**
 * Why `rel` cannot be read or written as a project file, or null when it
 * can (missing or a regular file). doctor runs on already-broken
 * projects: a directory at tokens/tokens.json or a regular file at
 * tokens/ used to crash even the read-only checks with a raw
 * EISDIR/ENOTDIR stack, and --fix crashed midway after earlier repairs.
 * Shape-wrong paths are reported as unfixable, never overwritten.
 */
function blockedShape(cwd: string, rel: string): string | null {
  const parts = rel.split('/');
  for (let i = 1; i < parts.length; i += 1) {
    const ancestor = parts.slice(0, i).join('/');
    const shape = shapeOf(cwd, ancestor);
    if (shape !== 'missing' && shape !== 'directory') {
      return `${ancestor}가 디렉터리가 아님`;
    }
  }
  const shape = shapeOf(cwd, rel);
  return shape === 'missing' || shape === 'file' ? null : `${rel}가 일반 파일이 아님`;
}

function readText(cwd: string, rel: string): string | null {
  return shapeOf(cwd, rel) === 'file' ? fs.readFileSync(path.join(cwd, rel), 'utf-8') : null;
}

function parseJsonc(text: string): unknown {
  // tsconfig.json allows comments and trailing commas; strip both before
  // JSON.parse. String literals are preserved by the regex alternation.
  const stripped = text.replace(
    /("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (m, str) => str ?? '',
  ).replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(stripped);
}

function checkTokensCss(cwd: string): DoctorCheck {
  const problems: string[] = [];
  // A shape-wrong SSOT (`[]`, `{"tokens":"x"}`) parses fine but is not a
  // token document; doctor used to pass it and --fix would not repair it
  // (copyIfMissing), so every later command failed on a "healthy" project.
  // Overwriting the user's SSOT is destructive, so it is never fixable.
  let unfixableCount = 0;
  const tokensBlocked = blockedShape(cwd, 'tokens/tokens.json');
  const tokensText = readText(cwd, 'tokens/tokens.json');
  if (tokensBlocked) {
    problems.push(`${tokensBlocked} (덮어쓰지 않음)`);
    unfixableCount += 1;
  } else if (tokensText === null) problems.push('tokens/tokens.json 없음');
  else {
    try {
      if (!isUnifiedTokensDocument(JSON.parse(tokensText))) {
        problems.push('tokens/tokens.json이 토큰 문서 모양이 아님 (덮어쓰지 않음)');
        unfixableCount += 1;
      }
    } catch {
      problems.push('tokens/tokens.json JSON 파싱 실패 (덮어쓰지 않음)');
      unfixableCount += 1;
    }
  }
  const cssBlocked = blockedShape(cwd, 'css/atom-ui.css');
  const cssText = readText(cwd, 'css/atom-ui.css');
  if (cssBlocked) {
    problems.push(`${cssBlocked} (덮어쓰지 않음)`);
    unfixableCount += 1;
  } else if (cssText === null) problems.push('css/atom-ui.css 없음');
  const globalCss = GLOBAL_CSS_CANDIDATES.filter((rel) => shapeOf(cwd, rel) === 'file');
  const linked = globalCss.filter((rel) => (readText(cwd, rel) ?? '').includes('atom-ui.css'));
  if (cssText !== null && globalCss.length > 0 && linked.length === 0) {
    problems.push(`전역 CSS(${globalCss.join(', ')})에 atom-ui.css import 없음`);
  }
  if (problems.length > 0) {
    // Fixable only when some problem is mechanical (missing file/link);
    // a malformed SSOT alone must not invite a --fix that changes nothing.
    const fixable = problems.length > unfixableCount;
    return {
      id: 'tokens-css', label: '토큰 SSOT · CSS 링크', status: 'fail', fixable,
      detail: problems.join(' · '),
      hint: unfixableCount > 0
        ? '위 경로를 복원하거나 고친 뒤 다시 점검 (자동으로 덮어쓰지 않음)'
        : 'npx atomsystem doctor --fix (또는 init)',
    };
  }
  if (globalCss.length === 0) {
    return {
      id: 'tokens-css', label: '토큰 SSOT · CSS 링크', status: 'warn', fixable: false,
      detail: 'tokens/tokens.json · css/atom-ui.css 있음, 전역 CSS 파일을 찾지 못해 링크 확인 불가',
      hint: '전역 CSS에 @import "./css/atom-ui.css"; 추가',
    };
  }
  return {
    id: 'tokens-css', label: '토큰 SSOT · CSS 링크', status: 'pass', fixable: false,
    detail: `tokens/tokens.json · css/atom-ui.css · ${linked.join(', ')} 링크됨`,
  };
}

function checkTsconfigAlias(cwd: string): DoctorCheck {
  const blocked = blockedShape(cwd, 'tsconfig.json');
  if (blocked) {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'fail', fixable: false,
      detail: `${blocked} (덮어쓰지 않음)`,
      hint: 'tsconfig.json 경로를 고친 뒤 다시 점검',
    };
  }
  const text = readText(cwd, 'tsconfig.json');
  if (text === null) {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'warn', fixable: true,
      detail: 'tsconfig.json 없음 (@/components/ui import를 쓸 수 없음)',
      hint: 'npx atomsystem doctor --fix',
    };
  }
  let parsed: unknown;
  try {
    parsed = parseJsonc(text);
  } catch {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'fail', fixable: false,
      detail: 'tsconfig.json 파싱 실패 (주석/후행 쉼표 허용 파서로도 읽지 못함)',
      hint: 'tsconfig.json 문법 확인',
    };
  }
  // `null` used to crash the check with a raw TypeError, and a non-object
  // compilerOptions/paths would be spread into index keys by --fix.
  const compilerOptions = isPlainObject(parsed) ? parsed.compilerOptions : undefined;
  const paths = isPlainObject(compilerOptions) ? compilerOptions.paths : undefined;
  if (!isPlainObject(parsed)
    || (compilerOptions !== undefined && !isPlainObject(compilerOptions))
    || (paths !== undefined && !isPlainObject(paths))) {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'fail', fixable: false,
      detail: 'tsconfig.json 모양이 틀림 (루트/compilerOptions/paths는 객체여야 함, 덮어쓰지 않음)',
      hint: 'tsconfig.json 모양을 고친 뒤 다시 점검',
    };
  }
  const alias = paths?.['@/*'];
  if (Array.isArray(alias) && alias.length > 0) {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'pass', fixable: false,
      detail: `@/* -> ${alias.join(', ')}`,
    };
  }
  return {
    id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'warn', fixable: true,
    detail: 'compilerOptions.paths에 "@/*" 없음',
    hint: 'npx atomsystem doctor --fix',
  };
}

function checkManifestAndInstructions(cwd: string): DoctorCheck {
  const { registry, specErrors } = loadProjectRegistry(cwd);
  const drift = checkManifestDrift(cwd, registry);
  const problems: string[] = [];
  // An invalid *.atom.json spec registers nothing; regenerating the manifest
  // cannot fix it, so it is reported as its own unfixable problem.
  specErrors.forEach((e) => problems.push(`무효한 컴포넌트 스펙 ${e.file}: ${e.errors.join('; ')}`));
  if (!drift.ok) {
    if (!drift.manifestExists) problems.push('atom.manifest.json 없음');
    if (drift.changedPaths.length > 0) problems.push(`변경됨: ${drift.changedPaths.join(', ')}`);
    if (drift.missingPaths.length > 0) problems.push(`누락: ${drift.missingPaths.join(', ')}`);
    drift.templateErrors.forEach((err) => problems.push(`템플릿: ${err}`));
  }
  // A directory at atom.manifest.json or an instruction file cannot be
  // regenerated over; --fix used to crash on it after earlier repairs.
  const shapeProblems = ['atom.manifest.json', ...Object.values(AI_INSTRUCTION_TARGETS)]
    .map((rel) => blockedShape(cwd, rel))
    .filter((blocked): blocked is string => blocked !== null);
  shapeProblems.forEach((blocked) => problems.push(`${blocked} (덮어쓰지 않음)`));
  const manifest = readAtomManifest(cwd);
  if (manifest) {
    const statuses = aiInstructionsStatus(manifest, (file) => readText(cwd, file));
    const present = statuses.filter((s) => s.present);
    const stale = present.filter((s) => !s.inSync);
    if (present.length === 0 && shapeProblems.length === 0) problems.push('AI 지침 파일 없음 (AGENTS.md 등)');
    else if (stale.length > 0) problems.push(`AI 지침 낡음: ${stale.map((s) => s.file).join(', ')}`);
  }
  if (problems.length > 0) {
    const onlySpecErrors = specErrors.length > 0 && problems.length === specErrors.length;
    return {
      id: 'manifest-drift', label: 'manifest · AI 지침 drift', status: 'fail',
      fixable: !onlySpecErrors && shapeProblems.length === 0,
      detail: problems.join(' · '),
      hint: onlySpecErrors
        ? '위 *.atom.json 스펙을 고친 뒤 npx atomsystem manifest'
        : shapeProblems.length > 0
          ? '위 경로를 고친 뒤 다시 점검 (자동으로 덮어쓰지 않음)'
          : 'npx atomsystem doctor --fix (또는 manifest + instructions --write)',
    };
  }
  return {
    id: 'manifest-drift', label: 'manifest · AI 지침 drift', status: 'pass', fixable: false,
    detail: 'atom.manifest.json과 AI 지침 블록이 SSOT와 동기화됨',
  };
}

function checkMcpConfig(cwd: string): DoctorCheck {
  const blocked = blockedShape(cwd, '.mcp.json');
  if (blocked) {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'fail', fixable: false,
      detail: `${blocked} (덮어쓰지 않음)`,
      hint: '.mcp.json 경로를 고친 뒤 npx atomsystem mcp --write-config',
    };
  }
  const text = readText(cwd, '.mcp.json');
  if (text === null) {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'warn', fixable: true,
      detail: '.mcp.json 없음 (AI 에이전트가 atomsystem 툴을 못 봄)',
      hint: 'npx atomsystem mcp --write-config',
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'fail', fixable: false,
      detail: '.mcp.json JSON 파싱 실패 (덮어쓰지 않음)',
      hint: '.mcp.json 문법 확인 후 npx atomsystem mcp --write-config',
    };
  }
  // `null` used to crash the check; a non-object mcpServers would be
  // silently discarded by the merge writer, losing the user's servers.
  const servers = isPlainObject(parsed) ? parsed.mcpServers : undefined;
  if (!isPlainObject(parsed) || (servers !== undefined && !isPlainObject(servers))) {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'fail', fixable: false,
      detail: '.mcp.json 모양이 틀림 (루트/mcpServers는 객체여야 함, 덮어쓰지 않음)',
      hint: '.mcp.json 모양을 고친 뒤 npx atomsystem mcp --write-config',
    };
  }
  const entry = servers?.atomsystem as { command?: unknown; args?: unknown } | undefined;
  const args = Array.isArray(entry?.args) ? entry.args.map(String) : [];
  if (entry && typeof entry.command === 'string' && args.includes('mcp')) {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'pass', fixable: false,
      detail: `atomsystem 서버 등록됨 (${entry.command} ${args.join(' ')})`,
    };
  }
  return {
    id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'warn', fixable: true,
    detail: '.mcp.json은 있지만 atomsystem 서버 항목이 없거나 mcp 인자가 없음',
    hint: 'npx atomsystem mcp --write-config (기존 서버 보존 병합)',
  };
}

/** Installed component ids whose declared/imported deps are not on disk. */
export function missingComponentDeps(cwd: string): { missing: Record<string, string[]>; installed: string[]; blocked: string[] } {
  const uiDir = path.join(cwd, 'components', 'ui');
  const installed: string[] = [];
  const missing: Record<string, string[]> = {};
  const blocked: string[] = [];
  const uiShape = shapeOf(cwd, 'components/ui');
  if (uiShape === 'missing') return { missing, installed, blocked };
  if (uiShape !== 'directory') {
    blocked.push('components/ui가 디렉터리가 아님');
    return { missing, installed, blocked };
  }
  const fileToId = new Map(Object.entries(COMPONENT_MAP).map(([id, file]) => [file, id]));
  for (const file of fs.readdirSync(uiDir).sort()) {
    const id = fileToId.get(file);
    if (!id) continue;
    if (shapeOf(cwd, `components/ui/${file}`) !== 'file') {
      blocked.push(`components/ui/${file}가 일반 파일이 아님`);
      continue;
    }
    installed.push(id);
    const source = fs.readFileSync(path.join(uiDir, file), 'utf-8');
    const needed = new Set([...(COMPONENT_DEPS[id] ?? []), ...siblingComponentImports(source)]);
    const absent = [...needed].filter((dep) => shapeOf(cwd, `components/ui/${COMPONENT_MAP[dep]}`) === 'missing');
    const absentSupport = supportModuleImports(source)
      .filter((mod) => shapeOf(cwd, `components/ui/${mod}`) === 'missing')
      .map((mod) => mod.replace(/\.ts$/, ''));
    const all = [...absent, ...absentSupport].sort();
    if (all.length > 0) missing[id] = all;
  }
  return { missing, installed, blocked };
}

function checkComponentDeps(cwd: string): DoctorCheck {
  const { missing, installed, blocked } = missingComponentDeps(cwd);
  if (blocked.length > 0) {
    return {
      id: 'component-deps', label: '컴포넌트 의존성', status: 'fail', fixable: false,
      detail: `${blocked.join(' · ')} (덮어쓰지 않음)`,
      hint: '위 경로를 고친 뒤 다시 점검',
    };
  }
  const entries = Object.entries(missing);
  if (entries.length > 0) {
    return {
      id: 'component-deps', label: '컴포넌트 의존성', status: 'fail', fixable: true,
      detail: entries.map(([id, deps]) => `${id} -> 누락 ${deps.join(', ')}`).join(' · '),
      hint: 'npx atomsystem doctor --fix (또는 add <누락 컴포넌트>)',
    };
  }
  return {
    id: 'component-deps', label: '컴포넌트 의존성', status: 'pass', fixable: false,
    detail: installed.length > 0
      ? `설치된 컴포넌트 ${installed.length}종 의존성 완비`
      : '설치된 컴포넌트 없음 (add로 설치)',
  };
}

function checkContrast(cwd: string): DoctorCheck {
  const blocked = blockedShape(cwd, 'tokens/tokens.json');
  const text = readText(cwd, 'tokens/tokens.json');
  if (text === null) {
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'fail', fixable: false,
      detail: blocked
        ? `${blocked} — 대비를 계산할 수 없음`
        : 'tokens/tokens.json이 없어 대비를 계산할 수 없음',
      hint: blocked ? 'tokens/tokens.json 경로를 고친 뒤 다시 점검' : 'npx atomsystem doctor --fix 후 다시 점검',
    };
  }
  let tokens: unknown;
  try {
    tokens = JSON.parse(text);
  } catch {
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'fail', fixable: false,
      detail: 'tokens/tokens.json JSON 파싱 실패',
      hint: 'tokens/tokens.json 문법 확인',
    };
  }
  if (!isUnifiedTokensDocument(tokens)) {
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'fail', fixable: false,
      detail: 'tokens/tokens.json이 토큰 문서 모양이 아니라 대비를 계산할 수 없음',
      hint: 'tokens/tokens.json을 복원하거나 고친 뒤 다시 점검',
    };
  }
  const pairs = auditTokenContrast(tokens);
  if (pairs.length === 0) {
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'warn', fixable: false,
      detail: '시맨틱 text/surface 쌍을 찾지 못해 대비 확인 불가',
      hint: 'npx atomsystem tokens --contrast',
    };
  }
  const failing = pairs.filter((p) => !p.aa);
  if (failing.length > 0) {
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'fail', fixable: false,
      detail: failing.map((p) => `${p.foreground} on ${p.background} ${p.ratio}:1`).join(' · '),
      hint: '채움 색상은 디자인 결정이라 자동 수정하지 않음 — npx atomsystem tokens --contrast',
    };
  }
  return {
    id: 'contrast', label: 'WCAG AA 대비', status: 'pass', fixable: false,
    detail: `시맨틱 쌍 ${pairs.length}개 전부 AA(4.5:1) 통과`,
  };
}

export function runDoctorChecks(cwd: string): DoctorCheck[] {
  return [
    checkTokensCss(cwd),
    checkTsconfigAlias(cwd),
    checkManifestAndInstructions(cwd),
    checkMcpConfig(cwd),
    checkComponentDeps(cwd),
    checkContrast(cwd),
  ];
}

function summarize(cwd: string, checks: DoctorCheck[], fixed: string[]): DoctorReport {
  const summary = {
    pass: checks.filter((c) => c.status === 'pass').length,
    warn: checks.filter((c) => c.status === 'warn').length,
    fail: checks.filter((c) => c.status === 'fail').length,
  };
  return { cwd, ok: summary.fail === 0, checks, summary, fixed };
}

function copyIfMissing(cwd: string, src: string, rel: string): boolean {
  // Shape-wrong destinations (directory at the file path, regular file
  // at an ancestor) are reported by the checks; copying must neither
  // crash on them nor claim the repair.
  if (blockedShape(cwd, rel) !== null || shapeOf(cwd, rel) !== 'missing' || !fs.existsSync(src)) return false;
  const dest = path.join(cwd, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

/**
 * Apply the mechanical repairs for every fixable non-pass check, in
 * dependency order (SSOT/CSS first so manifest regeneration sees them,
 * component installs before manifest so installed flags are right).
 * Returns human-readable repair lines; unfixable problems are left for
 * the re-check to report.
 */
export function applyDoctorFixes(cwd: string, checks: DoctorCheck[], fixers: DoctorFixers): string[] {
  const fixed: string[] = [];
  const needs = (id: DoctorCheck['id']) => checks.some((c) => c.id === id && c.status !== 'pass' && c.fixable);

  if (needs('tokens-css')) {
    if (copyIfMissing(cwd, path.join(fixers.pkgRoot, 'tokens', 'tokens.json'), 'tokens/tokens.json')) {
      fixed.push('tokens/tokens.json 복사');
    }
    if (copyIfMissing(cwd, path.join(fixers.pkgRoot, 'css', 'atom-ui.css'), 'css/atom-ui.css')) {
      fixed.push('css/atom-ui.css 복사');
    }
    const link = fixers.linkCss(cwd);
    link.updatedFiles.forEach((f) => fixed.push(`${f}에 atom-ui.css 링크`));
  }

  if (needs('tsconfig-alias') && blockedShape(cwd, 'tsconfig.json') === null) {
    const tsconfigPath = path.join(cwd, 'tsconfig.json');
    const existing = readText(cwd, 'tsconfig.json');
    try {
      const raw: unknown = existing ? parseJsonc(existing) : {};
      // Never spread a shape-wrong tsconfig into index keys; the check
      // already reports it as unfixable, this guards stale check lists.
      if (!isPlainObject(raw)
        || (raw.compilerOptions !== undefined && !isPlainObject(raw.compilerOptions))
        || (isPlainObject(raw.compilerOptions)
          && raw.compilerOptions.paths !== undefined
          && !isPlainObject(raw.compilerOptions.paths))) {
        throw new Error('tsconfig.json shape is not mergeable');
      }
      const parsed = raw as {
        compilerOptions?: { paths?: Record<string, string[]> } & Record<string, unknown>;
      };
      // A brand-new tsconfig needs more than the alias: installed
      // components and plan --code output are .tsx, so a paths-only
      // file fails tsc with "--jsx is not set" right after doctor
      // reported the fix. Existing files only gain the alias.
      parsed.compilerOptions = parsed.compilerOptions ?? (existing ? {} : {
        target: 'ES2022',
        lib: ['DOM', 'DOM.Iterable', 'ES2022'],
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        isolatedModules: true,
        noEmit: true,
      });
      parsed.compilerOptions.paths = { ...(parsed.compilerOptions.paths ?? {}), '@/*': ['./*'] };
      fs.writeFileSync(tsconfigPath, `${JSON.stringify(parsed, null, 2)}\n`);
      fixed.push(existing ? 'tsconfig.json에 "@/*" alias 추가' : 'tsconfig.json 생성 ("@/*" alias 포함)');
    } catch {
      // Unparseable tsconfig: reported as unfixable by the check itself.
    }
  }

  if (needs('component-deps')) {
    const { missing } = missingComponentDeps(cwd);
    const toInstall = [...new Set(Object.values(missing).flat())]
      .filter((id) => COMPONENT_MAP[id])
      .sort();
    for (const id of toInstall) {
      fixers.installComponent(cwd, id);
      fixed.push(`누락 컴포넌트 설치: ${id}`);
    }
    // Support modules ride along with their component install; if a
    // support module is still missing its owner was not reinstalled, so
    // copy it directly from the package.
    const after = missingComponentDeps(cwd);
    for (const deps of Object.values(after.missing)) {
      for (const dep of deps) {
        if (COMPONENT_MAP[dep]) continue;
        const mod = `${dep}.ts`;
        if (copyIfMissing(cwd, path.join(fixers.pkgRoot, 'components', 'ui', mod), `components/ui/${mod}`)) {
          fixed.push(`지원 모듈 복사: components/ui/${mod}`);
        }
      }
    }
  }

  if (needs('mcp-config')) {
    try {
      const result = fixers.writeMcpConfig(cwd);
      fixed.push(`.mcp.json ${result.created ? '생성' : '병합'} (atomsystem 서버 등록)`);
    } catch {
      // Malformed .mcp.json is unfixable; the re-check reports it.
    }
  }

  if ((needs('manifest-drift') || fixed.length > 0) && blockedShape(cwd, 'atom.manifest.json') === null) {
    // Any repair above (SSOT/CSS copy, component install) changes hashed
    // files, so regenerate the manifest + instruction blocks last. A
    // shape-wrong manifest/instruction path is reported by the check;
    // writing over it would crash after the earlier repairs.
    const { registry } = loadProjectRegistry(cwd);
    const { manifest } = writeAtomManifest(cwd, registry);
    fixed.push('atom.manifest.json 재생성');
    const statuses = refreshAiInstructions(
      manifest,
      (file) => readText(cwd, file),
      (file, content) => {
        if (blockedShape(cwd, file) === null) fs.writeFileSync(path.join(cwd, file), content);
      },
    );
    statuses.filter((s) => s.updated && blockedShape(cwd, s.file) === null)
      .forEach((s) => fixed.push(`${s.file} AI 지침 블록 재생성`));
    if (!statuses.some((s) => s.present) && shapeOf(cwd, 'AGENTS.md') === 'missing') {
      fs.writeFileSync(path.join(cwd, 'AGENTS.md'), upsertAiInstructions('', renderAiInstructions(manifest)));
      fixed.push('AGENTS.md 생성 (AI 지침 블록)');
    }
  }

  return fixed;
}

export function runDoctor(cwd: string, options: { fix?: boolean; fixers?: DoctorFixers } = {}): DoctorReport {
  const checks = runDoctorChecks(cwd);
  if (!options.fix || !options.fixers) return summarize(cwd, checks, []);
  const fixed = applyDoctorFixes(cwd, checks, options.fixers);
  return summarize(cwd, runDoctorChecks(cwd), fixed);
}

export function formatDoctorLines(report: DoctorReport): string[] {
  const icon = { pass: '✅', warn: '⚠️', fail: '❌' } as const;
  const lines = [`🩺 atomsystem doctor — ${report.cwd}`];
  report.fixed.forEach((f) => lines.push(`  🔧 ${f}`));
  for (const check of report.checks) {
    lines.push(`  ${icon[check.status]} ${check.label}: ${check.detail}`);
    if (check.status !== 'pass' && check.hint) lines.push(`     ↳ ${check.hint}`);
  }
  const { pass, warn, fail } = report.summary;
  lines.push(report.ok
    ? `\n✅ doctor 통과 (pass ${pass} · warn ${warn} · fail 0)`
    : `\n❌ doctor 실패 (pass ${pass} · warn ${warn} · fail ${fail}) — fixable 항목은 --fix로 고칠 수 있어요.`);
  return lines;
}
