// Shared MCP project loading, argument guards, and path confinement.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { buildAtomManifest, checkManifestDrift, readAtomManifest, type AtomManifest } from '../../../lib/services/atomManifest';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  type AtomSpecError,
} from '../../../lib/services/studioRegistryServer';
import { aiInstructionsStatus } from '../../../lib/services/aiInstructions';
import {
  findSemanticPresetDivergence,
  findSsotReferenceIssues,
  formatSemanticPresetDivergenceLines,
  formatSsotReferenceIssueLines,
  semanticPresetDivergenceRemedy,
  ssotReferenceIssuesMessage,
  type SemanticPresetDivergence,
  type SsotReferenceIssues,
} from '../../../lib/services/tokenReferenceAudit';
import { isUnifiedTokensDocument } from '../../../lib/tokens';
import { decodeAuthoredText, parseJsonStrict } from '../../../packages/figma-plugin/src/strictJson';
import { AT_ALIAS_FIX, atAliasStatus, type AtAliasStatus } from '../../../lib/services/planCodegen';

export interface McpProject {
  cwd: string;
  /** Freshly generated manifest from the current SSOT (never stale). */
  manifest: AtomManifest;
  /** Manifest as stored on disk, null when missing/invalid. */
  storedManifest: AtomManifest | null;
  tokens: unknown;
  tokensPath: string;
  /**
   * SSOT files present but unreadable. The manifest above then comes from
   * the baseline registry, so registry-derived reads must refuse instead
   * of presenting defaults as the project's truth (custom components and
   * tokens would silently vanish). Status/audit report the files instead.
   */
  malformedSsotFiles: string[];
  /**
   * Unresolved token references / unknown active theme in the SSOT.
   * The freshly built manifest registers phantom ids around them
   * (a typo'd alias counted as a 181st token), so registry-derived
   * reads refuse and status/audit report the issues instead.
   */
  ssotReferenceIssues: SsotReferenceIssues;
  /**
   * Semantic edits the active preset overrides in the compiled CSS.
   * Token reads would return the overridden semantic value as the
   * resolved value, so registry-derived reads refuse and
   * status/audit report the divergence instead.
   */
  semanticPresetDivergence: SemanticPresetDivergence[];
  /**
   * Invalid component specs (broken custom component file, duplicate
   * id, stale registration). The manifest still registers the component,
   * so registry-derived reads refuse and status/audit report instead of
   * presenting a component whose generated import cannot build.
   */
  specErrors: AtomSpecError[];
}

/** Re-read the whole project; called on every tool/resource request. */
export function loadMcpProject(cwd: string): McpProject {
  const root = path.resolve(cwd);
  const { registry, specErrors } = loadProjectRegistry(root);
  const { manifest } = buildAtomManifest(root, registry);
  const tokensPath = path.join(root, manifest.ssot.tokens);
  let tokens: unknown = null;
  try {
    tokens = parseJsonStrict(fs.readFileSync(tokensPath));
  } catch {
    tokens = null;
  }
  return {
    cwd: root,
    manifest,
    storedManifest: readAtomManifest(root),
    tokens,
    tokensPath,
    malformedSsotFiles: findMalformedSsotFiles(root),
    ssotReferenceIssues: findSsotReferenceIssues(root),
    semanticPresetDivergence: isUnifiedTokensDocument(tokens)
      ? findSemanticPresetDivergence(tokens)
      : [],
    specErrors,
  };
}

/** Refuse a registry-derived read while the SSOT cannot be read back,
 *  or while its token references do not resolve (the manifest built
 *  around them registers phantom token ids as if they existed). */
export function assertReadableSsot(project: McpProject, label: string): void {
  if (project.malformedSsotFiles.length > 0) {
    throw new McpToolError(
      `${malformedSsotMessage(project.malformedSsotFiles)} ` +
        `"${label}" was not served from the baseline registry, which would hide the project's custom tokens/components.`,
    );
  }
  if (project.ssotReferenceIssues.unresolved.length > 0 || project.ssotReferenceIssues.unknownActiveTheme) {
    const lines = formatSsotReferenceIssueLines(project.ssotReferenceIssues).slice(0, 3).join('; ');
    throw new McpToolError(
      `${ssotReferenceIssuesMessage(project.ssotReferenceIssues)} — ${lines}. ` +
        `"${label}" was not served from a manifest derived from unresolved token references. ` +
        'Fix tokens/tokens.json (get_project_status lists every issue), then retry.',
    );
  }
  if (project.semanticPresetDivergence.length > 0) {
    const divergence = project.semanticPresetDivergence;
    const lines = formatSemanticPresetDivergenceLines(divergence).slice(0, 3).join('; ');
    throw new McpToolError(
      `시맨틱 토큰 편집이 활성 테마에 덮입니다 ${divergence.length}건 — ${lines}. ` +
        `"${label}" was not served with semantic values the active preset overrides in the rendered CSS. ` +
        `${semanticPresetDivergenceRemedy(divergence[0].activeThemeId)} ` +
        '(get_project_status lists every divergence), then retry.',
    );
  }
  if (project.specErrors.length > 0) {
    const lines = project.specErrors
      .flatMap((e) => e.errors.map((err) => `${e.file}: ${err}`))
      .slice(0, 3)
      .join('; ');
    throw new McpToolError(
      `무효한 컴포넌트 스펙 ${project.specErrors.length}건 — ${lines}. ` +
        `"${label}" was not served from a registry check/doctor refuse. ` +
        'Fix or remove the file above, run `npx atomsystem sync` (get_project_status lists every spec error), then retry.',
    );
  }
}

export function manifestDrift(project: McpProject) {
  const { registry } = loadProjectRegistry(project.cwd);
  return checkManifestDrift(project.cwd, registry);
}

export function aiSync(project: McpProject) {
  const statuses = aiInstructionsStatus(project.manifest, (file) => {
    const abs = path.join(project.cwd, file);
    return fs.existsSync(abs) ? decodeAuthoredText(fs.readFileSync(abs)) : null;
  });
  return {
    inSync: statuses.every((s) => !s.present || s.inSync),
    files: statuses,
  };
}

export class McpToolError extends Error {}

// Trim centrally: get_recipe/install_components already normalized their
// ids, but the other tools read raw strings, so " Button " was an unknown
// component, " src " a missing audit directory, and a " primary " token
// query ranked a palette token first (the untrimmed needle never matched
// --atom-color-primary). Whitespace-only counts as absent.
export function requireString(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new McpToolError(`"${key}" is required and must be a non-empty string.`);
  }
  return value.trim();
}

export function optionalString(args: Record<string, unknown>, key: string): string | undefined {
  const value = args[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function optionalStringArray(
  args: Record<string, unknown>,
  key: string,
): string[] | undefined {
  const value = args[key];
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new McpToolError(`"${key}" must be an array of strings.`);
  }
  return value as string[];
}

export function requirePlan(args: Record<string, unknown>): unknown {
  if (!('plan' in args) || args.plan === null || typeof args.plan !== 'object') {
    throw new McpToolError('"plan" is required and must be a composition plan object.');
  }
  return args.plan;
}


// ---------------------------------------------------------------------------
// Execution tools (Sprint 4). Writes are confined to the project root the
// server was started for: every target path is resolved and checked
// lexically AND through symlinks (nearest existing ancestor), so neither
// "../" escapes, absolute outside paths, nor a symlinked directory inside
// the project can redirect a write outside it. dryRun previews the exact
// files/ids without touching disk. Engine chatter (install/refresh logs)
// is captured instead of printed: stdout is protocol-only.
// ---------------------------------------------------------------------------

export function assertPathInsideProject(root: string, candidate: string, label: string): string {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, candidate);
  const inside = (base: string, target: string) =>
    target === base || target.startsWith(`${base}${path.sep}`);
  if (!inside(resolvedRoot, resolved)) {
    throw new McpToolError(`"${label}" must stay inside the project directory (${resolvedRoot}).`);
  }
  // Symlink escape, including broken links: a destination (or ancestor)
  // that is a symlink to outside redirects the write there, and a
  // broken link's target is created by that write, so existence-based
  // realpath checks alone miss it. Walk each path component and check
  // where every link actually points.
  let realRootForLinks = resolvedRoot;
  try {
    realRootForLinks = fs.realpathSync(resolvedRoot);
  } catch { /* root missing: lexical root is the only reference */ }
  const relParts = path.relative(resolvedRoot, resolved).split(path.sep).filter(Boolean);
  let prefix = resolvedRoot;
  for (const part of relParts) {
    prefix = path.join(prefix, part);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(prefix);
    } catch {
      break; // missing component: nothing below it can be a link
    }
    if (!stat.isSymbolicLink()) continue;
    const target = path.resolve(path.dirname(prefix), fs.readlinkSync(prefix));
    if (!inside(resolvedRoot, target) && !inside(realRootForLinks, target)) {
      throw new McpToolError(
        `"${label}" resolves outside the project directory through a symlink (${path.relative(resolvedRoot, prefix)}). Nothing was written.`,
      );
    }
  }
  // Symlink escape: the nearest existing ancestor must also resolve inside.
  let ancestor = resolved;
  while (!fs.existsSync(ancestor) && ancestor !== resolvedRoot) {
    ancestor = path.dirname(ancestor);
  }
  try {
    const realRoot = fs.realpathSync(resolvedRoot);
    const realAncestor = fs.realpathSync(ancestor);
    if (!inside(realRoot, realAncestor)) {
      throw new McpToolError(`"${label}" resolves outside the project directory through a symlink.`);
    }
  } catch (err) {
    if (err instanceof McpToolError) throw err;
    // Root itself missing/unreadable: the lexical check above already ran.
  }
  return resolved;
}

/** Every file an execution tool is about to write must stay inside the
 * project root, symlinked destinations included. Checking only the
 * target directory let a symlinked AGENTS.md / css/atom-ui.css /
 * .mcp.json redirect the manifest, theme, and doctor writes outside
 * the project the server was started for. */
export function assertDestinationsInsideProject(root: string, relPaths: string[]): void {
  for (const rel of [...new Set(relPaths)]) {
    assertPathInsideProject(root, rel, rel);
  }
}

/** Optional targetDir arg -> guarded absolute project (sub)root. */
export function targetRoot(project: McpProject, args: Record<string, unknown>): string {
  const targetDir = optionalString(args, 'targetDir');
  if (!targetDir) return project.cwd;
  const resolved = assertPathInsideProject(project.cwd, targetDir, 'targetDir');
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new McpToolError(`"targetDir" is not an existing directory inside the project: ${targetDir}`);
  }
  return resolved;
}

export function quiet<T>(fn: () => T): { result: T; log: string[] } {
  const log: string[] = [];
  const original = console.log;
  console.log = (...parts: unknown[]) => {
    log.push(parts.map((part) => String(part)).join(' '));
  };
  try {
    return { result: fn(), log };
  } finally {
    console.log = original;
  }
}

export interface ThemePresetInfo {
  id: string;
  name: string;
  mode: string;
}

export function themePresets(
  project: McpProject,
  root: string = project.cwd,
): { activeThemeId: string | null; presets: ThemePresetInfo[] } {
  // A nested targetDir project carries its own presets; reading the MCP
  // server's startup project would reject its themes as unknown (or
  // describe the wrong project in dry-run/previous-theme metadata).
  let source: unknown = project.tokens;
  if (path.resolve(root) !== path.resolve(project.cwd)) {
    try {
      source = parseJsonStrict(fs.readFileSync(path.join(root, 'tokens', 'tokens.json')));
    } catch {
      source = null;
    }
  }
  const tokens = source as
    | { theme?: { activeThemeId?: unknown; presets?: Record<string, { name?: unknown; mode?: unknown }> } }
    | null;
  const presets = Object.entries(tokens?.theme?.presets ?? {}).map(([id, preset]) => ({
    id,
    name: typeof preset?.name === 'string' ? preset.name : id,
    mode: typeof preset?.mode === 'string' ? preset.mode : 'light',
  }));
  return {
    activeThemeId: typeof tokens?.theme?.activeThemeId === 'string' ? tokens.theme.activeThemeId : null,
    presets,
  };
}

/**
 * Generated React code imports '@/components/ui/*', but init creates no
 * tsconfig alias, so every project-aware surface that hands out such code
 * (generate_code_from_plan, get_recipe, get_component_spec) must warn the
 * same way the CLI plan --code does, or an agent installs the missing
 * components, writes the code, and only learns from a bare TS2307 that
 * every import is broken.
 */
export function projectCodeAlias(cwd: string): { aliasStatus: AtAliasStatus; warnings: string[] } {
  const configFile = ['tsconfig.json', 'jsconfig.json']
    .map((name) => path.join(cwd, name))
    .find((candidate) => fs.existsSync(candidate));
  const aliasStatus = atAliasStatus(configFile ? decodeAuthoredText(fs.readFileSync(configFile)) : null);
  return {
    aliasStatus,
    warnings: aliasStatus === 'ok'
      ? []
      : [`⚠️ The generated '@/components/ui/*' imports will not resolve in this project (${aliasStatus === 'missing' ? 'no @/* path in tsconfig' : '@/* does not point at the project root'}; components install at components/ui). Add to tsconfig.json: ${AT_ALIAS_FIX}`],
  };
}

export type ToolHandler = (project: McpProject, args: Record<string, unknown>) => unknown;
