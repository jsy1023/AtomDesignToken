import fs from 'fs';
import path from 'path';
import { AI_INSTRUCTION_TARGETS, aiInstructionsStatus, refreshAiInstructions, renderAiInstructions, upsertAiInstructions } from './aiInstructions';
import { checkManifestDrift, readAtomManifest, writeAtomManifest } from './atomManifest';
import { BLOCK_MAP, COMPONENT_DEPS, COMPONENT_MAP, blockComponentImports, siblingComponentImports, supportModuleImports } from './componentDeps';
import { findMalformedSsotFiles, loadProjectRegistry } from './studioRegistryServer';
import { auditTokenContrast } from './tokenContrast';
import {
  findSsotReferenceIssues,
  hasSsotReferenceIssues,
  findSemanticPresetDivergence,
  findUnknownActiveTheme,
  findUnresolvedTokenReferences,
  formatSemanticPresetDivergenceLines,
  formatUnknownActiveThemeLine,
  formatUnresolvedTokenReferenceLines,
  semanticPresetDivergenceRemedy,
} from './tokenReferenceAudit';
import { isUnifiedTokensDocument } from '../tokens';
import { hasAtomCssImport } from './cssImportLink';
import { evaluateAtomsystemMcpEntry } from './mcpConfigEntry';
import { declaredPackages, externalPackageImports, packageResolves } from './externalPackages';
import { barrelExports, moduleBasenameCollisions } from './componentScaffold';
import {
  UNIVERSAL_COMPONENT_MARKER,
  applyBreakpointMediaValues,
  readModularBaseCss,
  stripStudioDelimitedStyles,
} from './cssBundleWriter';
import { compileTokensToCss } from '../../src/tokenCompiler';
import { decodeAuthoredText, parseJsonStrict, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

/**
 * `atomsystem doctor [--fix] [--json] [--cwd=<path>]` self-diagnosis.
 *
 * Six checks over the installed project (not the package): SSOT/CSS
 * presence and global-CSS link, tsconfig `@/*` alias, manifest + AI
 * instruction drift, `.mcp.json` wiring, installed component/block
 * dependency completeness, and WCAG AA token contrast. Read-only by default;
 * `--fix` applies only the safe, mechanical repairs (copy a missing
 * SSOT from the package, restore a missing CSS bundle by compiling the
 * local SSOT, link global CSS, add the alias, regenerate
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
  return shapeOf(cwd, rel) === 'file' ? decodeAuthoredText(fs.readFileSync(path.join(cwd, rel))) : null;
}

/** Semantic edits the active preset would override in the project SSOT. */
function hasSemanticPresetDivergence(cwd: string): boolean {
  const text = readText(cwd, 'tokens/tokens.json');
  if (text === null) return false;
  try {
    const tokens: unknown = parseJsonStrict(text);
    return isUnifiedTokensDocument(tokens) && findSemanticPresetDivergence(tokens).length > 0;
  } catch {
    return false;
  }
}

function parseJsonc(text: string): unknown {
  // tsconfig.json allows comments and trailing commas; strip both before
  // JSON.parse. String literals are preserved by the regex alternation.
  const stripped = text.replace(
    /("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (m, str) => str ?? '',
  ).replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(stripUtf8Bom(stripped));
}

/**
 * Minimal JSONC object scanner for --fix edits. Rewriting tsconfig.json
 * through JSON.parse + JSON.stringify silently deleted every comment
 * (and the user's formatting) when doctor only meant to add one alias,
 * so the fix inserts/replaces text spans and leaves the rest untouched.
 * Callers validate the parsed shape first; this only locates members.
 */
interface JsoncMember { key: string; valueStart: number; valueEnd: number }
interface JsoncObject { start: number; members: JsoncMember[] }

function skipJsoncTrivia(text: string, i: number): number {
  for (;;) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (text.startsWith('//', i)) {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
    } else if (text.startsWith('/*', i)) {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
    } else return i;
  }
}

function scanJsoncString(text: string, i: number): number {
  i += 1;
  while (i < text.length) {
    if (text[i] === '\\') i += 2;
    else if (text[i] === '"') return i + 1;
    else i += 1;
  }
  return i;
}

function scanJsoncValue(text: string, i: number): number {
  if (text[i] === '"') return scanJsoncString(text, i);
  if (text[i] === '{' || text[i] === '[') {
    const stack = [text[i] === '{' ? '}' : ']'];
    i += 1;
    while (i < text.length && stack.length > 0) {
      const ch = text[i];
      if (ch === '"') i = scanJsoncString(text, i);
      else if (text.startsWith('//', i) || text.startsWith('/*', i)) i = skipJsoncTrivia(text, i);
      else if (ch === '{' || ch === '[') { stack.push(ch === '{' ? '}' : ']'); i += 1; }
      else if (ch === stack[stack.length - 1]) { stack.pop(); i += 1; }
      else i += 1;
    }
    return i;
  }
  // Primitive (number/true/false/null): ends at the last meaningful
  // character before the member separator, so a trailing comment
  // after the value is not part of the span.
  let end = i;
  while (i < text.length && !',}]'.includes(text[i])) {
    if (text.startsWith('//', i) || text.startsWith('/*', i)) i = skipJsoncTrivia(text, i);
    else if (/\s/.test(text[i])) i += 1;
    else { i += 1; end = i; }
  }
  return end;
}

function scanJsoncObject(text: string, start: number): JsoncObject {
  const members: JsoncMember[] = [];
  let i = skipJsoncTrivia(text, start + 1);
  while (i < text.length && text[i] !== '}') {
    const keyEnd = scanJsoncString(text, i);
    const key = JSON.parse(text.slice(i, keyEnd)) as string;
    i = skipJsoncTrivia(text, keyEnd);
    i = skipJsoncTrivia(text, i + 1); // ':' separator
    const valueStart = i;
    const valueEnd = scanJsoncValue(text, i);
    members.push({ key, valueStart, valueEnd });
    i = skipJsoncTrivia(text, valueEnd);
    if (text[i] === ',') i = skipJsoncTrivia(text, i + 1);
  }
  return { start, members };
}

/** Last occurrence wins, matching JSON.parse duplicate-key semantics. */
function jsoncMember(obj: JsoncObject, key: string): JsoncMember | undefined {
  return [...obj.members].reverse().find((m) => m.key === key);
}

function insertJsoncMember(text: string, obj: JsoncObject, entry: string): string {
  const at = obj.start + 1;
  const insertion = obj.members.length === 0 ? entry : `\n${entry},`;
  return `${text.slice(0, at)}${insertion}${text.slice(at)}`;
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
      // Duplicated keys compile last-wins elsewhere refused; doctor must
      // not pass such an SSOT as healthy.
      if (!isUnifiedTokensDocument(parseJsonStrict(tokensText))) {
        problems.push('tokens/tokens.json이 토큰 문서 모양이 아님 (덮어쓰지 않음)');
        unfixableCount += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      problems.push(message.includes('중복된 JSON 키')
        ? `tokens/tokens.json ${message} (덮어쓰지 않음)`
        : 'tokens/tokens.json JSON 파싱 실패 (덮어쓰지 않음)');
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
  // A commented-out import or a comment mentioning atom-ui.css is not a
  // link; only a real @import resolving to css/atom-ui.css (or the
  // package entry) counts.
  const linked = globalCss.filter((rel) => hasAtomCssImport(readText(cwd, rel) ?? '', rel));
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

interface EffectiveTsconfig {
  paths?: Record<string, unknown>;
  /** Directory of the config that declared `paths` (entries resolve from it). */
  pathsDir: string;
  /** Display name of that config, relative to the project root. */
  pathsSource: string;
  baseUrl?: string;
  /** Directory of the config that declared `baseUrl`. */
  baseUrlDir: string;
}

function resolveExtendsTarget(spec: string, fromDir: string): string | null {
  const candidates: string[] = [];
  if (spec.startsWith('./') || spec.startsWith('../') || path.isAbsolute(spec)) {
    const abs = path.resolve(fromDir, spec);
    candidates.push(abs);
    if (!abs.endsWith('.json')) candidates.push(`${abs}.json`);
  } else {
    // Package extends (`@acme/tsconfig/base.json`, `@acme/tsconfig`):
    // TS resolves it through node_modules from the declaring config upward.
    for (let dir = fromDir; ; dir = path.dirname(dir)) {
      const abs = path.join(dir, 'node_modules', spec);
      candidates.push(abs);
      if (!abs.endsWith('.json')) candidates.push(`${abs}.json`, path.join(abs, 'tsconfig.json'));
      if (path.dirname(dir) === dir) break;
    }
  }
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch { /* keep looking */ }
  }
  return null;
}

/**
 * Merge `compilerOptions.paths`/`baseUrl` across the `extends` chain the
 * way TS does: bases apply in order (later array entries win), the local
 * config wins overall, and `paths` is replaced wholesale, never merged.
 * Each value remembers which config declared it, because relative entries
 * resolve from that config's directory — a base in config/ or in
 * node_modules points somewhere else than the project root. A missing,
 * unparseable, shape-wrong, or cyclic base is an error, not a guess:
 * TS itself cannot load such a project.
 */
function loadEffectiveTsconfig(
  cwd: string,
  absConfig: string,
  parsed: Record<string, unknown>,
  visited: Set<string>,
): EffectiveTsconfig | { error: string } {
  const key = fs.existsSync(absConfig) ? fs.realpathSync(absConfig) : absConfig;
  if (visited.has(key)) {
    return { error: `tsconfig extends 순환 (${path.relative(cwd, absConfig)})` };
  }
  if (visited.size >= 16) return { error: 'tsconfig extends 체인이 너무 깊음' };
  visited.add(key);
  const dir = path.dirname(absConfig);
  const eff: EffectiveTsconfig = { pathsDir: dir, pathsSource: path.relative(cwd, absConfig), baseUrlDir: dir };

  const ext = parsed.extends;
  if (ext !== undefined && typeof ext !== 'string'
    && !(Array.isArray(ext) && ext.every((e) => typeof e === 'string'))) {
    return { error: `${path.relative(cwd, absConfig)}의 extends 모양이 틀림 (문자열 또는 문자열 배열이어야 함)` };
  }
  for (const spec of ext === undefined ? [] : [ext].flat()) {
    const target = resolveExtendsTarget(spec, dir);
    if (target === null) {
      return { error: `tsconfig extends 대상을 찾을 수 없음: ${spec} (${path.relative(cwd, absConfig)}에서 선언)` };
    }
    let baseParsed: unknown;
    try {
      baseParsed = parseJsonc(decodeAuthoredText(fs.readFileSync(target)));
    } catch {
      return { error: `tsconfig extends 대상 파싱 실패: ${path.relative(cwd, target)}` };
    }
    const baseOptions = isPlainObject(baseParsed) ? baseParsed.compilerOptions : undefined;
    const basePaths = isPlainObject(baseOptions) ? baseOptions.paths : undefined;
    if (!isPlainObject(baseParsed)
      || (baseOptions !== undefined && !isPlainObject(baseOptions))
      || (basePaths !== undefined && !isPlainObject(basePaths))) {
      return { error: `tsconfig extends 대상 모양이 틀림: ${path.relative(cwd, target)}` };
    }
    const base = loadEffectiveTsconfig(cwd, target, baseParsed, visited);
    if ('error' in base) return base;
    Object.assign(eff, base);
  }

  const options = isPlainObject(parsed.compilerOptions) ? parsed.compilerOptions : undefined;
  if (options && isPlainObject(options.paths)) {
    eff.paths = options.paths;
    eff.pathsDir = dir;
    eff.pathsSource = path.relative(cwd, absConfig);
  }
  if (options && typeof options.baseUrl === 'string') {
    eff.baseUrl = options.baseUrl;
    eff.baseUrlDir = dir;
  }
  return eff;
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
  // The alias may be inherited: monorepo and shared-preset projects put
  // paths/baseUrl in an extended base config, so reading only the local
  // file reported a working alias as missing (and --fix would have added
  // a redundant local override) or a src-pointing inherited alias as
  // fixable when overriding it repoints every @/ import.
  const eff = loadEffectiveTsconfig(cwd, path.join(cwd, 'tsconfig.json'), parsed, new Set());
  if ('error' in eff) {
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'fail', fixable: false,
      detail: eff.error,
      hint: 'tsconfig extends 체인을 고친 뒤 다시 점검',
    };
  }
  const alias = eff.paths?.['@/*'];
  const inherited = eff.pathsSource !== 'tsconfig.json' ? ` (${eff.pathsSource}에서 상속)` : '';
  if (Array.isArray(alias) && alias.length > 0) {
    // Presence is not resolution: the common Next.js src-layout alias
    // `@/* -> ./src/*` (or baseUrl ./src) sends @/components/ui to
    // src/components/ui, but atomsystem installs components/ui at the
    // project root, so every generated import fails while doctor said
    // pass. Resolve each entry the way TS does (baseUrl, else the
    // declaring config's directory) and require one to land on
    // components/ui.
    const baseDir = eff.baseUrl !== undefined
      ? path.resolve(eff.baseUrlDir, eff.baseUrl)
      : eff.pathsDir;
    const installedUi = path.join(cwd, 'components', 'ui');
    const resolved = alias.flatMap((entry) => {
      if (typeof entry !== 'string' || !entry.includes('*')) return [];
      const substituted = entry.replace('*', 'components/ui');
      return [path.resolve(baseDir, substituted)];
    });
    if (resolved.includes(installedUi)) {
      return {
        id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'pass', fixable: false,
        detail: `@/* -> ${alias.join(', ')}${inherited}`,
      };
    }
    if (resolved.length > 0) {
      const targets = resolved.map((abs) => path.relative(cwd, abs) || '.').join(', ');
      return {
        id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'warn', fixable: false,
        detail: `@/* -> ${alias.join(', ')}${inherited} (@/components/ui가 ${targets}로 해소되지만 컴포넌트는 components/ui에 설치됨)`,
        hint: 'tsconfig "@/*"를 ["./*"]로 바꾸거나 components/ui를 alias가 가리키는 위치로 이동 (다른 @/ import가 깨질 수 있어 --fix가 자동 변경하지 않음)',
      };
    }
    return {
      id: 'tsconfig-alias', label: 'tsconfig @/* alias', status: 'warn', fixable: true,
      detail: 'compilerOptions.paths의 "@/*" 항목이 유효한 경로 패턴이 아님',
      hint: 'npx atomsystem doctor --fix',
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
    parsed = parseJsonStrict(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'fail', fixable: false,
      detail: message.includes('중복된 JSON 키')
        ? `.mcp.json ${message} (덮어쓰지 않음)`
        : '.mcp.json JSON 파싱 실패 (덮어쓰지 않음)',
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
  if (entry === undefined) {
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'warn', fixable: true,
      detail: '.mcp.json은 있지만 atomsystem 서버 항목이 없음',
      hint: 'npx atomsystem mcp --write-config (기존 서버 보존 병합)',
    };
  }
  // An entry that merely mentions `mcp` (echo, another package, a
  // --cwd pin to another project) leaves the agent without this
  // project's tools while looking registered.
  const verdict = evaluateAtomsystemMcpEntry(entry, cwd);
  if (verdict.ok) {
    const args = Array.isArray(entry.args) ? entry.args.join(' ') : '';
    return {
      id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'pass', fixable: false,
      detail: `atomsystem 서버 등록됨 (${entry.command} ${args})`.trim(),
    };
  }
  return {
    id: 'mcp-config', label: '.mcp.json MCP 설정', status: 'warn', fixable: true,
    detail: `.mcp.json atomsystem 항목이 이 프로젝트 서버를 띄우지 않음: ${verdict.reason}`,
    hint: 'npx atomsystem mcp --write-config (기존 서버 보존 병합)',
  };
}

/**
 * Installed component/block ids whose declared/imported deps are not on
 * disk. Blocks live in components/blocks and import their components
 * from the `../ui` barrel, so a deleted dep file — or a barrel that no
 * longer re-exports it — breaks the block while every installed
 * component still looks complete; doctor used to pass that project.
 */
export function missingComponentDeps(cwd: string): {
  missing: Record<string, string[]>;
  installed: string[];
  installedBlocks: string[];
  /** Block-imported component ids present on disk but not barrel-exported. */
  barrelMissing: string[];
  /** External packages installed sources import but the project neither
   * declares in package.json nor resolves from node_modules, mapped to
   * the installed component/block ids that import them. */
  missingPackages: Record<string, string[]>;
  blocked: string[];
} {
  const installed: string[] = [];
  const installedBlocks: string[] = [];
  const missing: Record<string, string[]> = {};
  const blocked: string[] = [];
  const blockDeps = new Set<string>();
  const packageOwners = new Map<string, Set<string>>();
  const notePackages = (owner: string, source: string) => {
    for (const pkg of externalPackageImports(source)) {
      if (!packageOwners.has(pkg)) packageOwners.set(pkg, new Set());
      packageOwners.get(pkg)!.add(owner);
    }
  };

  const uiShape = shapeOf(cwd, 'components/ui');
  if (uiShape !== 'missing' && uiShape !== 'directory') {
    blocked.push('components/ui가 디렉터리가 아님');
  } else if (uiShape === 'directory') {
    const uiDir = path.join(cwd, 'components', 'ui');
    const fileToId = new Map(Object.entries(COMPONENT_MAP).map(([id, file]) => [file, id]));
    for (const file of fs.readdirSync(uiDir).sort()) {
      const id = fileToId.get(file);
      if (!id) continue;
      if (shapeOf(cwd, `components/ui/${file}`) !== 'file') {
        blocked.push(`components/ui/${file}가 일반 파일이 아님`);
        continue;
      }
      installed.push(id);
      const source = decodeAuthoredText(fs.readFileSync(path.join(uiDir, file)));
      notePackages(id, source);
      for (const mod of supportModuleImports(source)) {
        const modSource = readText(cwd, `components/ui/${mod}`);
        if (modSource !== null) notePackages(id, modSource);
      }
      const needed = new Set([...(COMPONENT_DEPS[id] ?? []), ...siblingComponentImports(source)]);
      const absent = [...needed].filter((dep) => shapeOf(cwd, `components/ui/${COMPONENT_MAP[dep]}`) === 'missing');
      const absentSupport = supportModuleImports(source)
        .filter((mod) => shapeOf(cwd, `components/ui/${mod}`) === 'missing')
        .map((mod) => mod.replace(/\.ts$/, ''));
      const all = [...absent, ...absentSupport].sort();
      if (all.length > 0) missing[id] = all;
    }
  }

  const blocksShape = shapeOf(cwd, 'components/blocks');
  if (blocksShape !== 'missing' && blocksShape !== 'directory') {
    blocked.push('components/blocks가 디렉터리가 아님');
  } else if (blocksShape === 'directory') {
    const blocksDir = path.join(cwd, 'components', 'blocks');
    const fileToBlock = new Map(Object.entries(BLOCK_MAP).map(([id, block]) => [block.file, id]));
    for (const file of fs.readdirSync(blocksDir).sort()) {
      const id = fileToBlock.get(file);
      if (!id) continue;
      if (shapeOf(cwd, `components/blocks/${file}`) !== 'file') {
        blocked.push(`components/blocks/${file}가 일반 파일이 아님`);
        continue;
      }
      installedBlocks.push(id);
      const source = decodeAuthoredText(fs.readFileSync(path.join(blocksDir, file)));
      notePackages(id, source);
      const needed = new Set([...BLOCK_MAP[id].deps, ...blockComponentImports(source)]);
      needed.forEach((dep) => blockDeps.add(dep));
      const absent = [...needed]
        .filter((dep) => shapeOf(cwd, `components/ui/${COMPONENT_MAP[dep]}`) === 'missing')
        .sort();
      if (absent.length > 0) missing[id] = absent;
    }
  }

  // Only block imports go through the barrel, so only they require an
  // export line; a missing dep file is already reported above and its
  // reinstall restores the export too.
  const barrelMissing: string[] = [];
  if (installedBlocks.length > 0) {
    const barrelShape = shapeOf(cwd, 'components/ui/index.ts');
    if (barrelShape !== 'missing' && barrelShape !== 'file') {
      blocked.push('components/ui/index.ts가 일반 파일이 아님');
    } else {
      const barrel = readText(cwd, 'components/ui/index.ts') ?? '';
      for (const dep of [...blockDeps].sort()) {
        if (shapeOf(cwd, `components/ui/${COMPONENT_MAP[dep]}`) !== 'file') continue;
        const pascalName = COMPONENT_MAP[dep].replace(/\.tsx$/, '');
        if (!barrelExports(barrel, pascalName)) barrelMissing.push(dep);
      }
    }
  }
  // `add` warns about undeclared packages once, at install time; a
  // package later removed from package.json (or a hand-copied
  // component) left doctor passing a project whose first build fails
  // with "Cannot find module". Declared-but-not-installed still passes
  // (fresh clone), as does a hoisted workspace copy that resolves.
  const declared = declaredPackages(cwd);
  const missingPackages: Record<string, string[]> = {};
  for (const pkg of [...packageOwners.keys()].sort()) {
    if (declared.has(pkg) || packageResolves(cwd, pkg)) continue;
    missingPackages[pkg] = [...packageOwners.get(pkg)!].sort();
  }
  return { missing, installed, installedBlocks, barrelMissing, missingPackages, blocked };
}

function checkComponentDeps(cwd: string): DoctorCheck {
  // Same-basename module pairs (Overlay.tsx + overlay.ts): extensionless
  // imports resolve one file and shadow the other, so the barrel can
  // re-export the support module instead of the component while every
  // other check passes. Not auto-fixable — renaming is the user's call.
  const collisions = moduleBasenameCollisions(path.join(cwd, 'components', 'ui'));
  if (collisions.length > 0) {
    return {
      id: 'component-deps', label: '컴포넌트 의존성', status: 'fail', fixable: false,
      detail: `components/ui에 같은 이름의 모듈 파일이 겹침: ${collisions.join(' · ')} (확장자 없는 import가 한쪽만 해석해 다른 쪽이 가려짐)`,
      hint: '겹치는 파일 중 하나의 이름을 바꾸거나 옮긴 뒤 다시 점검',
    };
  }
  const { missing, installed, installedBlocks, barrelMissing, missingPackages, blocked } = missingComponentDeps(cwd);
  if (blocked.length > 0) {
    return {
      id: 'component-deps', label: '컴포넌트 의존성', status: 'fail', fixable: false,
      detail: `${blocked.join(' · ')} (덮어쓰지 않음)`,
      hint: '위 경로를 고친 뒤 다시 점검',
    };
  }
  const entries = Object.entries(missing);
  const packageEntries = Object.entries(missingPackages);
  if (entries.length > 0 || barrelMissing.length > 0 || packageEntries.length > 0) {
    const parts = entries.map(([id, deps]) => `${id} -> 누락 ${deps.join(', ')}`);
    if (barrelMissing.length > 0) {
      parts.push(`components/ui/index.ts에 export 없음: ${barrelMissing.join(', ')} (블록이 ../ui에서 import)`);
    }
    for (const [pkg, owners] of packageEntries) {
      parts.push(`package.json에 없는 패키지 import: ${pkg} (${owners.join(', ')})`);
    }
    // --fix reinstalls components but never installs packages (network
    // and lockfile changes are the user's call), so a package-only
    // failure is not fixable; a mixed failure is, for its component part.
    const fixable = entries.length > 0 || barrelMissing.length > 0;
    const hints = [
      fixable ? 'npx atomsystem doctor --fix (또는 add <누락 컴포넌트>)' : null,
      packageEntries.length > 0
        ? `npm install ${packageEntries.map(([pkg]) => pkg).join(' ')}`
        : null,
    ].filter(Boolean);
    return {
      id: 'component-deps', label: '컴포넌트 의존성', status: 'fail', fixable,
      detail: parts.join(' · '),
      hint: hints.join(' · '),
    };
  }
  const counts = [
    installed.length > 0 ? `컴포넌트 ${installed.length}종` : null,
    installedBlocks.length > 0 ? `블록 ${installedBlocks.length}종` : null,
  ].filter(Boolean);
  return {
    id: 'component-deps', label: '컴포넌트 의존성', status: 'pass', fixable: false,
    detail: counts.length > 0
      ? `설치된 ${counts.join(' · ')} 의존성 완비`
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
    tokens = parseJsonStrict(text);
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
  // A dangling alias is invisible to the pair audit (the active preset
  // overrides the broken semantic, or the pair silently drops), so doctor
  // passed while `check` failed on the same SSOT. Judge references first.
  // The same holds for a semantic edit the active preset overrides: the
  // audit reads semantic values that never reach the screen, so a
  // diverged SSOT passed here (and --fix regenerated the manifest
  // around it) while `check` failed and build:tokens refused.
  const unresolved = findUnresolvedTokenReferences(tokens);
  const unknownTheme = findUnknownActiveTheme(tokens);
  const divergence = findSemanticPresetDivergence(tokens);
  if (unresolved.length > 0 || unknownTheme || divergence.length > 0) {
    const lines = [
      ...formatUnresolvedTokenReferenceLines(unresolved),
      ...(unknownTheme ? [formatUnknownActiveThemeLine(unknownTheme)] : []),
      ...formatSemanticPresetDivergenceLines(divergence),
    ];
    return {
      id: 'contrast', label: 'WCAG AA 대비', status: 'fail', fixable: false,
      detail: divergence.length > 0 && unresolved.length === 0 && !unknownTheme
        ? `시맨틱 토큰 편집이 활성 테마에 덮입니다 ${divergence.length}건 — ${lines.slice(0, 3).join(' · ')}${lines.length > 3 ? ` · 외 ${lines.length - 3}건` : ''}`
        : `해결되지 않는 토큰 참조 ${lines.length}건 — ${lines.slice(0, 3).join(' · ')}${lines.length > 3 ? ` · 외 ${lines.length - 3}건` : ''}`,
      hint: divergence.length > 0
        ? semanticPresetDivergenceRemedy(divergence[0].activeThemeId)
        : 'tokens/tokens.json의 참조를 고친 뒤 다시 점검',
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
 * Restore a missing css/atom-ui.css by compiling the project's own
 * SSOT. Copying the packaged bundle instead silently reverted a
 * themed/customized project to the default theme while doctor
 * reported ok, and `check` then failed on CSS drift. The universal
 * component classes are not generated from tokens, so they come from
 * the project's css/base modules or the packaged bundle's section.
 * Returns null when there is no local SSOT to compile (missing or
 * malformed), leaving the packaged copy as the fallback; a unified
 * SSOT that fails to compile is left unrestored rather than masked
 * with default-theme CSS, so the re-check keeps reporting the failure.
 */
function restoreCssBundle(cwd: string, pkgRoot: string): boolean | null {
  if (blockedShape(cwd, 'css/atom-ui.css') !== null || shapeOf(cwd, 'css/atom-ui.css') !== 'missing') {
    return false;
  }
  const tokensText = readText(cwd, 'tokens/tokens.json');
  if (tokensText === null) return null;
  let tokens: unknown;
  try {
    tokens = parseJsonStrict(tokensText);
  } catch {
    return null;
  }
  if (!isUnifiedTokensDocument(tokens)) return null;
  let compiled: string;
  try {
    compiled = stripStudioDelimitedStyles(compileTokensToCss(tokens as Record<string, any>)).trimEnd();
  } catch {
    return false;
  }
  const packagedCssPath = path.join(pkgRoot, 'css', 'atom-ui.css');
  const packagedCss = fs.existsSync(packagedCssPath) ? fs.readFileSync(packagedCssPath, 'utf-8') : null;
  let universalSection = readModularBaseCss(cwd);
  if (!universalSection && packagedCss) {
    const splitIdx = packagedCss.indexOf(UNIVERSAL_COMPONENT_MARKER);
    if (splitIdx !== -1) {
      universalSection = stripStudioDelimitedStyles(packagedCss.slice(splitIdx)).trimEnd();
    }
  }
  if (universalSection) {
    universalSection = applyBreakpointMediaValues(universalSection, compiled, packagedCss);
  }
  const dest = path.join(cwd, 'css', 'atom-ui.css');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, universalSection ? `${compiled}\n\n${universalSection}\n` : `${compiled}\n`, 'utf-8');
  // css/tokens.css is the same generated token section; refresh it
  // when present so check does not keep failing on the stale copy.
  if (shapeOf(cwd, 'css/tokens.css') === 'file' && blockedShape(cwd, 'css/tokens.css') === null) {
    fs.writeFileSync(path.join(cwd, 'css', 'tokens.css'), `${compiled}\n`, 'utf-8');
  }
  return true;
}

function toPosixPath(p: string): string {
  return p.split(path.sep).join('/');
}

/**
 * The `@/*` entry that resolves to the project root from wherever TS
 * will resolve it: the effective baseUrl directory when one is set
 * (possibly inherited, e.g. ./src, where "./*" would land in src/ and
 * the re-check would still fail), else the local config's directory.
 */
function aliasEntryForRoot(cwd: string, eff: EffectiveTsconfig | null): string {
  const baseDir = eff?.baseUrl !== undefined
    ? path.resolve(eff.baseUrlDir, eff.baseUrl)
    : cwd;
  const rel = toPosixPath(path.relative(baseDir, cwd));
  if (rel === '') return './*';
  return rel.startsWith('..') ? `${rel}/*` : `./${rel}/*`;
}

/**
 * Re-express an inherited paths entry relative to the project root.
 * Without a baseUrl, entries resolve from the config that declared
 * them, so copying `./src/*` verbatim from config/tsconfig.base.json
 * into the root tsconfig would silently repoint it at ./src.
 */
function rebasePathsEntry(entry: string, fromDir: string, toDir: string): string {
  if (!entry.startsWith('./') && !entry.startsWith('../')) return entry;
  const star = entry.indexOf('*');
  const prefix = star === -1 ? entry : entry.slice(0, star);
  const rel = toPosixPath(path.relative(toDir, path.resolve(fromDir, prefix)));
  const rebased = rel === '' ? '.' : rel.startsWith('..') ? rel : `./${rel}`;
  return star === -1 ? rebased : `${rebased}/*`;
}

/**
 * Add (or repair) the `@/*` alias in an existing tsconfig by text
 * insertion, preserving comments and formatting. When the local file
 * has no paths of its own, inherited aliases are copied in first: TS
 * replaces paths wholesale across extends, so a local block holding
 * only @/* would silently delete every inherited alias.
 */
function addAliasToTsconfigText(cwd: string, text: string, raw: Record<string, unknown>): string {
  const effResult = loadEffectiveTsconfig(cwd, path.join(cwd, 'tsconfig.json'), raw, new Set());
  const eff = 'error' in effResult ? null : effResult;
  const aliasEntry = `"@/*": ${JSON.stringify([aliasEntryForRoot(cwd, eff)])}`;

  const root = scanJsoncObject(text, skipJsoncTrivia(text, 0));
  const optionsMember = jsoncMember(root, 'compilerOptions');
  if (!optionsMember) {
    return insertJsoncMember(text, root, `"compilerOptions": { "paths": { ${pathsWithInherited(cwd, eff, aliasEntry)} } }`);
  }
  const options = scanJsoncObject(text, optionsMember.valueStart);
  const pathsMember = jsoncMember(options, 'paths');
  if (!pathsMember) {
    return insertJsoncMember(text, options, `"paths": { ${pathsWithInherited(cwd, eff, aliasEntry)} }`);
  }
  const paths = scanJsoncObject(text, pathsMember.valueStart);
  const aliasMember = jsoncMember(paths, '@/*');
  if (!aliasMember) return insertJsoncMember(text, paths, aliasEntry);
  // Present but not a valid pattern (the fixable case): replace only
  // its value span, keeping surrounding comments and other aliases.
  return `${text.slice(0, aliasMember.valueStart)}${JSON.stringify([aliasEntryForRoot(cwd, eff)])}${text.slice(aliasMember.valueEnd)}`;
}

function pathsWithInherited(cwd: string, eff: EffectiveTsconfig | null, aliasEntry: string): string {
  const entries: string[] = [];
  if (eff?.paths && eff.pathsSource !== 'tsconfig.json') {
    for (const [key, value] of Object.entries(eff.paths)) {
      if (key === '@/*') continue;
      // With an effective baseUrl, entries resolve from it wherever
      // they are declared, so they copy verbatim; without one they
      // resolve from the declaring config and must be rebased.
      const copied = Array.isArray(value) && eff.baseUrl === undefined
        ? value.map((v) => (typeof v === 'string' ? rebasePathsEntry(v, eff.pathsDir, cwd) : v))
        : value;
      entries.push(`${JSON.stringify(key)}: ${JSON.stringify(copied)}`);
    }
  }
  entries.push(aliasEntry);
  return entries.join(', ');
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
    const restored = restoreCssBundle(cwd, fixers.pkgRoot);
    if (restored) {
      fixed.push('css/atom-ui.css 복원 (로컬 SSOT 컴파일)');
    } else if (restored === null
      && copyIfMissing(cwd, path.join(fixers.pkgRoot, 'css', 'atom-ui.css'), 'css/atom-ui.css')) {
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
      if (existing) {
        // Existing files only gain the alias, by text insertion:
        // reserializing the parsed JSONC deleted every comment.
        fs.writeFileSync(tsconfigPath, addAliasToTsconfigText(cwd, existing, raw));
      } else {
        // A brand-new tsconfig needs more than the alias: installed
        // components and plan --code output are .tsx, so a paths-only
        // file fails tsc with "--jsx is not set" right after doctor
        // reported the fix.
        const created = {
          compilerOptions: {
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
            paths: { '@/*': ['./*'] },
          },
        };
        fs.writeFileSync(tsconfigPath, `${JSON.stringify(created, null, 2)}\n`);
      }
      fixed.push(existing ? 'tsconfig.json에 "@/*" alias 추가' : 'tsconfig.json 생성 ("@/*" alias 포함)');
    } catch {
      // Unparseable tsconfig: reported as unfixable by the check itself.
    }
  }

  if (needs('component-deps')) {
    const { missing, barrelMissing } = missingComponentDeps(cwd);
    const missingIds = new Set(Object.values(missing).flat().filter((id) => COMPONENT_MAP[id]));
    // Reinstalling a barrel-missing component keeps its file and only
    // restores the export line the installed blocks import through.
    const toInstall = [...new Set([...missingIds, ...barrelMissing])].sort();
    for (const id of toInstall) {
      fixers.installComponent(cwd, id);
      fixed.push(missingIds.has(id)
        ? `누락 컴포넌트 설치: ${id}`
        : `components/ui/index.ts export 복구: ${id}`);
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

  // A malformed SSOT loads as baseline defaults; regenerating here
  // would drop the user's custom tokens from the manifest/guides.
  // Unresolved references would register phantom token ids instead,
  // and a diverged SSOT would register semantic values the active
  // preset overrides on screen. The checks already fail on all
  // three — leave both files untouched.
  if ((needs('manifest-drift') || fixed.length > 0) && blockedShape(cwd, 'atom.manifest.json') === null && findMalformedSsotFiles(cwd).length === 0 && !hasSsotReferenceIssues(findSsotReferenceIssues(cwd)) && !hasSemanticPresetDivergence(cwd)) {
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
