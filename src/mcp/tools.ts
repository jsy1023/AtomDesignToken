// MCP tool implementations. Every call re-reads the target project from
// disk (tokens/tokens.json, atom.manifest.json, templates/*.template.json)
// so a token saved in the local studio is visible to the AI agent without
// restarting the MCP server. All logic delegates to the existing engines;
// this module only adapts them to structured JSON payloads.

import fs from 'fs';
import path from 'path';
import {
  buildAtomManifest,
  checkManifestDrift,
  collectResolvedTokenValues,
  readAtomManifest,
  type AtomManifest,
} from '../../lib/services/atomManifest';
import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { aiInstructionsStatus, renderAiInstructions } from '../../lib/services/aiInstructions';
import { buildComponentExamples } from '../../lib/services/componentExamples';
import { buildComponentTokenUsage } from '../../lib/services/componentTokenUsage';
import {
  BLOCK_MAP,
  COMPONENT_DEPS,
  COMPONENT_MAP,
  resolveAddName,
  supportModuleImports,
  transitiveComponentDeps,
} from '../../lib/services/componentDeps';
import { runDoctor, runDoctorChecks } from '../../lib/services/doctor';
import { ensureLocalCssLinked } from '../cssLinker';
import { installUiComponent } from '../commands/add';
import { PKG_ROOT, refreshManifest } from '../commands/context';
import { applyGatewayTheme } from '../studioGateway';
import { RECIPES, recipeComponents, recipeTemplatePath, resolveRecipe } from '../../lib/services/recipes';
import { searchStudioTokens } from '../../lib/services/studioTokenSearch';
import { auditTokenUsage } from '../../lib/services/tokenAudit';
import { auditTokenContrast } from '../../lib/services/tokenContrast';
import { fixCompositionPlan } from '../../lib/services/planFix';
import { PLAN_CODE_FORMATS, planToCode, type PlanCodeFormat } from '../../lib/services/planCodegen';
import { validateCompositionRequest } from '../../packages/figma-plugin/src/compositionPlan';
import { scanAndRefactorDirectory } from '../refactorEngine';
import type { McpResourceDefinition, McpToolDefinition } from './protocol';

export interface McpProject {
  cwd: string;
  /** Freshly generated manifest from the current SSOT (never stale). */
  manifest: AtomManifest;
  /** Manifest as stored on disk, null when missing/invalid. */
  storedManifest: AtomManifest | null;
  tokens: unknown;
  tokensPath: string;
}

/** Re-read the whole project; called on every tool/resource request. */
export function loadMcpProject(cwd: string): McpProject {
  const root = path.resolve(cwd);
  const { registry } = loadProjectRegistry(root);
  const { manifest } = buildAtomManifest(root, registry);
  const tokensPath = path.join(root, manifest.ssot.tokens);
  let tokens: unknown = null;
  try {
    tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
  } catch {
    tokens = null;
  }
  return { cwd: root, manifest, storedManifest: readAtomManifest(root), tokens, tokensPath };
}

function manifestDrift(project: McpProject) {
  const { registry } = loadProjectRegistry(project.cwd);
  return checkManifestDrift(project.cwd, registry);
}

function aiSync(project: McpProject) {
  const statuses = aiInstructionsStatus(project.manifest, (file) => {
    const abs = path.join(project.cwd, file);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf-8') : null;
  });
  return {
    inSync: statuses.every((s) => !s.present || s.inSync),
    files: statuses,
  };
}

export class McpToolError extends Error {}

function requireString(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new McpToolError(`"${key}" is required and must be a non-empty string.`);
  }
  return value;
}

function optionalString(args: Record<string, unknown>, key: string): string | undefined {
  const value = args[key];
  return typeof value === 'string' && value ? value : undefined;
}

function requirePlan(args: Record<string, unknown>): unknown {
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

/** Optional targetDir arg -> guarded absolute project (sub)root. */
function targetRoot(project: McpProject, args: Record<string, unknown>): string {
  const targetDir = optionalString(args, 'targetDir');
  if (!targetDir) return project.cwd;
  const resolved = assertPathInsideProject(project.cwd, targetDir, 'targetDir');
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new McpToolError(`"targetDir" is not an existing directory inside the project: ${targetDir}`);
  }
  return resolved;
}

function quiet<T>(fn: () => T): { result: T; log: string[] } {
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

interface ThemePresetInfo {
  id: string;
  name: string;
  mode: string;
}

function themePresets(
  project: McpProject,
  root: string = project.cwd,
): { activeThemeId: string | null; presets: ThemePresetInfo[] } {
  // A nested targetDir project has its own SSOT: read its tokens.json,
  // not the MCP server startup root's, or presets/active id mismatch.
  let rootTokens: unknown = project.tokens;
  if (path.resolve(root) !== path.resolve(project.cwd)) {
    try {
      rootTokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens', 'tokens.json'), 'utf-8'));
    } catch {
      rootTokens = null;
    }
  }
  const tokens = rootTokens as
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

type ToolHandler = (project: McpProject, args: Record<string, unknown>) => unknown;

const handlers: Record<string, ToolHandler> = {
  get_project_status(project) {
    const drift = manifestDrift(project);
    const ai = aiSync(project);
    return {
      cwd: project.cwd,
      manifestVersion: project.manifest.version,
      schemaVersion: project.manifest.schemaVersion,
      contentHash: project.manifest.contentHash,
      storedContentHash: project.storedManifest?.contentHash ?? null,
      registeredComponentsCount: project.manifest.components.length,
      installedComponents: project.manifest.components.filter((c) => c.installed).map((c) => c.id),
      registeredTokensCount: project.manifest.tokens.ids.length,
      templates: project.manifest.templates.map((t) => t.id),
      manifestDrift: drift,
      aiInstructionsInSync: ai.inSync,
      aiInstructions: ai.files,
      studioDefaultUrl: `http://localhost:${project.manifest.studio.port}`,
      activeThemeId: themePresets(project).activeThemeId,
      themePresets: themePresets(project).presets,
    };
  },

  list_components(project, args) {
    const category = optionalString(args, 'category');
    const query = optionalString(args, 'query')?.toLowerCase();
    const installedOnly = args.installedOnly === true;
    const components = project.manifest.components
      .filter((c) => !category || c.category === category)
      .filter((c) => !installedOnly || c.installed)
      .filter(
        (c) =>
          !query ||
          c.id.toLowerCase().includes(query) ||
          c.name.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query),
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        category: c.category,
        installed: c.installed,
        sourcePath: c.sourcePath,
        props: c.props,
        variants: c.variants,
        types: c.types,
        statuses: c.statuses,
        slots: c.slots,
        installCommand: `npx atomsystem add ${c.id}`,
      }));
    return { total: components.length, components };
  },

  get_component_spec(project, args) {
    const id = requireString(args, 'id');
    const component = project.manifest.components.find((c) => c.id === id);
    if (!component) {
      throw new McpToolError(
        `Unknown component "${id}". Registered ids: ${project.manifest.components.map((c) => c.id).join(', ')}`,
      );
    }
    const usage = buildComponentTokenUsage(
      project.manifest,
      collectResolvedTokenValues(project.cwd),
    ).find((u) => u.id === id);
    const example = buildComponentExamples(project.manifest).find((e) => e.id === id);
    return {
      ...component,
      boundTokens: usage?.tokens ?? [],
      dependencies: COMPONENT_DEPS[id] ?? [],
      transitiveDependencies: transitiveComponentDeps([id]).installOrder.filter((d) => d !== id),
      examplePlan: example?.plan ?? null,
      exampleCode: example?.reactCode ?? null,
      installCommand: `npx atomsystem add ${id}`,
    };
  },

  search_tokens(project, args) {
    const query = optionalString(args, 'query');
    const limit = typeof args.limit === 'number' ? args.limit : 100;
    // Fetch wide, then rank exact id/path hits first: a plain alphabetical
    // slice buried --atom-color-primary past the first 100 "primary" hits.
    const wide = searchStudioTokens(project.tokens, project.manifest, {
      q: query,
      tier: optionalString(args, 'tier'),
      family: optionalString(args, 'category'),
      limit: 500,
    });
    const needle = query?.toLowerCase();
    const rank = (t: (typeof wide.tokens)[number]): number => {
      if (!needle) return 0;
      const id = t.id?.toLowerCase();
      if (id === needle || t.path.toLowerCase() === needle) return 0;
      // Semantic theme tokens are the ones agents should reference; the
      // components tier repeats the same names per component.
      if (id?.endsWith(`-${needle}`) && t.tier === 'theme') return 1;
      if (id?.endsWith(`-${needle}`)) return 2;
      if (id?.includes(needle)) return 3;
      return 4;
    };
    const result = {
      ...wide,
      tokens: [...wide.tokens]
        .sort((a, b) => rank(a) - rank(b) || a.path.length - b.path.length)
        .slice(0, limit),
    };
    const resolved = collectResolvedTokenValues(project.cwd);
    return {
      total: result.total,
      tokens: result.tokens.map((t) => ({
        id: t.id,
        cssVar: t.id ? `var(${t.id})` : null,
        path: t.path,
        tier: t.tier,
        type: t.type,
        role: t.description ?? t.name ?? t.family,
        value: t.value,
        resolvedValue: t.id ? (resolved.get(t.id) ?? t.value) : t.value,
        used: t.used,
        usedByComponents: t.usedByComponents,
      })),
      facets: result.facets,
    };
  },

  list_recipes(project) {
    return {
      recipes: RECIPES.map((recipe) => ({
        id: recipe.id,
        title: recipe.title,
        goal: recipe.goal,
        when: recipe.when,
        templateId: recipe.templateId,
        requiredComponents: recipeComponents(recipe, project.manifest),
        installCommand: `npx atomsystem recipe ${recipe.id} --apply`,
      })),
    };
  },

  get_recipe(project, args) {
    const id = requireString(args, 'id');
    const recipe = resolveRecipe(id);
    if (!recipe) {
      throw new McpToolError(
        `Unknown recipe "${id}". Known recipes: ${RECIPES.map((r) => r.id).join(', ')}`,
      );
    }
    const template = project.manifest.templates.find((t) => t.id === recipe.templateId) ?? null;
    let generatedCode: string | null = null;
    if (template) {
      const { plan, report } = validateCompositionRequest(template.plan, project.manifest);
      if (plan && report.ok) generatedCode = planToCode(plan, project.manifest, 'react');
    }
    return {
      id: recipe.id,
      title: recipe.title,
      goal: recipe.goal,
      when: recipe.when,
      templateId: recipe.templateId,
      templatePath: recipeTemplatePath(recipe),
      requiredComponents: recipeComponents(recipe, project.manifest),
      template: template?.plan ?? null,
      generatedCode,
      installCommand: `npx atomsystem recipe ${recipe.id} --apply`,
    };
  },

  validate_plan(project, args) {
    const { plan, report } = validateCompositionRequest(requirePlan(args), project.manifest);
    return {
      valid: report.ok,
      errors: report.errors,
      mappings: report.mappings,
      usedComponents: report.usedComponents,
      usedTokens: report.usedTokens,
      nodeCount: report.nodeCount,
      manifestContentHash: report.manifestContentHash,
      plan,
    };
  },

  fix_plan(project, args) {
    const result = fixCompositionPlan(requirePlan(args), project.manifest);
    return {
      ok: result.ok,
      fixedPlan: result.fixed,
      changes: result.fixes,
      remainingErrors: result.report.errors,
      mappings: result.report.mappings,
    };
  },

  generate_code_from_plan(project, args) {
    const format = optionalString(args, 'format') ?? 'react';
    if (!PLAN_CODE_FORMATS.includes(format as PlanCodeFormat)) {
      throw new McpToolError(
        `format "${format}" is not supported; use one of: ${PLAN_CODE_FORMATS.join(', ')}.`,
      );
    }
    const { plan, report } = validateCompositionRequest(requirePlan(args), project.manifest);
    if (!plan || !report.ok) {
      // Structured failure: the agent fixes the plan and retries instead of
      // receiving code built from an invalid/off-system plan.
      return {
        __mcpError: true,
        valid: false,
        errors: report.errors,
        mappings: report.mappings,
        hint: 'Fix the errors (or call fix_plan) and retry; code is only generated from a valid plan.',
      };
    }
    return {
      format,
      valid: true,
      code: planToCode(plan, project.manifest, format as PlanCodeFormat),
      usedComponents: report.usedComponents,
      usedTokens: report.usedTokens,
      installCommand:
        report.usedComponents.length > 0
          ? `npx atomsystem add ${report.usedComponents.map((c) => c.id).join(' ')}`
          : null,
    };
  },

  audit_project(project, args) {
    const targetDir = optionalString(args, 'targetDir');
    const scanRoot = targetDir ? path.resolve(project.cwd, targetDir) : project.cwd;
    if (scanRoot !== project.cwd && !scanRoot.startsWith(`${project.cwd}${path.sep}`)) {
      throw new McpToolError('"targetDir" must stay inside the project directory.');
    }
    const refactor = fs.existsSync(scanRoot)
      ? scanAndRefactorDirectory(scanRoot, {
          fix: false,
          suggest: true,
          rawHtmlHints: true,
          tokensDoc: project.tokens,
        })
      : { scannedFiles: 0, totalMatches: 0, fixedFiles: 0, matches: [] };
    const contrast = auditTokenContrast(project.tokens);
    const tokenAudit = auditTokenUsage(project.manifest);
    const drift = manifestDrift(project);
    return {
      targetDir: path.relative(project.cwd, scanRoot) || '.',
      hardcoded: {
        scannedFiles: refactor.scannedFiles,
        totalMatches: refactor.totalMatches,
        matches: refactor.matches.slice(0, 100),
      },
      contrast: {
        pairs: contrast,
        aaViolations: contrast.filter((p) => !p.aa),
      },
      tokens: {
        totalTokens: tokenAudit.totalTokens,
        usedCount: tokenAudit.usedTokens.length,
        unusedTokens: tokenAudit.unusedTokens,
      },
      manifestDrift: drift,
    };
  },

  apply_theme(project, args) {
    const themeId = requireString(args, 'themeId');
    const dryRun = args.dryRun === true;
    const root = targetRoot(project, args);
    const { activeThemeId, presets } = themePresets(project, root);
    const preset = presets.find((p) => p.id === themeId);
    if (!preset) {
      throw new McpToolError(
        `Unknown theme preset "${themeId}". ${presets.length} presets are registered in tokens/tokens.json (see get_project_status themePresets).`,
      );
    }
    const wouldWrite = [
      'tokens/tokens.json',
      'css/tokens.css',
      'css/atom-ui.css',
      'atom.manifest.json',
      'AI instruction blocks (existing AGENTS.md/CLAUDE.md/GEMINI.md/.cursorrules)',
    ];
    // Symlink-escape guard on every write destination (files and their
    // parents), not just the selected root directory.
    for (const rel of [
      'tokens/tokens.json',
      'css/tokens.css',
      'css/atom-ui.css',
      'atom.manifest.json',
      'AGENTS.md',
      'CLAUDE.md',
      'GEMINI.md',
      '.cursorrules',
    ]) {
      assertPathInsideProject(root, rel, rel);
    }
    if (dryRun) {
      return { dryRun: true, themeId, name: preset.name, mode: preset.mode, activeThemeId, wouldWrite };
    }
    const { result, log } = quiet(() => applyGatewayTheme(root, themeId));
    return {
      dryRun: false,
      themeId: result.themeId,
      name: result.name,
      mode: result.mode,
      previousThemeId: activeThemeId,
      wrote: wouldWrite,
      manifestDriftOk: result.status.ssot.driftOk,
      contentHash: result.status.ssot.contentHash,
      doctor: {
        pass: result.status.doctor.pass,
        warn: result.status.doctor.warn,
        fail: result.status.doctor.fail,
      },
      log,
    };
  },

  install_components(project, args) {
    const dryRun = args.dryRun === true;
    const force = args.force === true;
    const root = targetRoot(project, args);
    if (!Array.isArray(args.ids) || args.ids.length === 0) {
      throw new McpToolError('"ids" is required and must be a non-empty array of component ids.');
    }
    const requested: string[] = [];
    for (const raw of args.ids) {
      if (typeof raw !== 'string' || !raw.trim()) {
        throw new McpToolError('"ids" must contain only non-empty component id strings.');
      }
      const resolved = resolveAddName(raw);
      if (!resolved || !COMPONENT_MAP[resolved.name]) {
        const isBlock = resolved ? !!BLOCK_MAP[resolved.name] : false;
        throw new McpToolError(
          isBlock
            ? `"${raw}" is a block, not a component; install it with: npx atomsystem add ${resolved!.name}`
            : `Unknown component "${raw}". Registered ids: ${Object.keys(COMPONENT_MAP).sort().join(', ')}`,
        );
      }
      if (!requested.includes(resolved.name)) requested.push(resolved.name);
    }
    const { installOrder } = transitiveComponentDeps(requested);
    const uiDir = assertPathInsideProject(root, path.join('components', 'ui'), 'components/ui');
    const statusOf = (id: string) =>
      fs.existsSync(path.join(uiDir, COMPONENT_MAP[id])) ? 'exists' : 'missing';
    const plan = installOrder.map((id) => ({
      id,
      file: `components/ui/${COMPONENT_MAP[id]}`,
      before: statusOf(id),
      action: statusOf(id) === 'missing' ? 'install' : force ? 'overwrite' : 'keep',
    }));
    for (const entry of plan) {
      assertPathInsideProject(root, entry.file, entry.file);
    }
    assertPathInsideProject(root, 'components/ui/index.ts', 'components/ui/index.ts');
    assertPathInsideProject(root, 'atom.manifest.json', 'atom.manifest.json');
    if (dryRun) {
      const supportFiles = new Set<string>();
      for (const id of installOrder) {
        try {
          const code = fs.readFileSync(path.join(PKG_ROOT, 'components', 'ui', COMPONENT_MAP[id]), 'utf-8');
          for (const support of supportModuleImports(code)) supportFiles.add(`components/ui/${support}`);
        } catch {
          // Source unreadable: component file itself is still listed.
        }
      }
      const wouldWrite = [
        ...plan.filter((p) => p.action !== 'keep').map((p) => p.file),
        ...[...supportFiles].sort(),
        'components/ui/index.ts',
        'atom.manifest.json',
        'AI instruction blocks (existing AGENTS.md/CLAUDE.md/GEMINI.md/.cursorrules)',
      ];
      return { dryRun: true, requested, installOrder, plan, wouldWrite };
    }
    const visited = new Set<string>();
    const { log } = quiet(() => {
      for (const id of requested) installUiComponent(root, id, visited, force);
      refreshManifest(root);
    });
    return {
      dryRun: false,
      requested,
      installed: plan.filter((p) => p.action === 'install').map((p) => p.id),
      overwritten: plan.filter((p) => p.action === 'overwrite').map((p) => p.id),
      kept: plan.filter((p) => p.action === 'keep').map((p) => p.id),
      files: plan.map((p) => p.file),
      manifestRefreshed: true,
      log,
    };
  },

  run_doctor(project, args) {
    const fix = args.fix === true;
    const dryRun = args.dryRun === true;
    const root = targetRoot(project, args);
    if (!fix || dryRun) {
      const checks = runDoctorChecks(root);
      const summary = {
        pass: checks.filter((c) => c.status === 'pass').length,
        warn: checks.filter((c) => c.status === 'warn').length,
        fail: checks.filter((c) => c.status === 'fail').length,
      };
      return {
        cwd: root,
        dryRun,
        fix: false,
        ok: summary.fail === 0,
        checks,
        summary,
        fixed: [],
        wouldFix: checks.filter((c) => c.status !== 'pass' && c.fixable).map((c) => c.id),
      };
    }
    const { result, log } = quiet(() =>
      runDoctor(root, {
        fix: true,
        fixers: {
          pkgRoot: PKG_ROOT,
          linkCss: ensureLocalCssLinked,
          writeMcpConfig,
          installComponent: (dir, id) => installUiComponent(dir, id),
        },
      }),
    );
    return { ...result, dryRun: false, fix: true, log };
  },
};

const objectSchema = (
  properties: Record<string, unknown>,
  required?: string[],
): McpToolDefinition['inputSchema'] => ({
  type: 'object',
  properties,
  ...(required ? { required } : {}),
  additionalProperties: false,
});

const stringProp = (description: string) => ({ type: 'string', description });
const planProp = {
  type: 'object',
  description:
    'Composition plan: { id, name, root: { component, props?, layout?, tokenRefs?, children?, slots? } } using only registered component ids/props/token ids.',
};

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'get_project_status',
    description:
      'Current AtomSystem project status: manifest version/hash, registered/installed components, manifest drift, AI-instruction sync, studio URL. Re-reads the SSOT on every call.',
    inputSchema: objectSchema({}),
  },
  {
    name: 'list_components',
    description: 'List registered components with props/variants/types/statuses/slots; filter by category, query, or installedOnly.',
    inputSchema: objectSchema({
      category: stringProp('Component category filter, e.g. form, feedback, navigation.'),
      query: stringProp('Substring match on component id/name/category.'),
      installedOnly: { type: 'boolean', description: 'Only components already installed in the project.' },
    }),
  },
  {
    name: 'get_component_spec',
    description: 'Full spec for one component: props/variants/types/statuses/slots, bound tokens with resolved values, dependencies, example plan + React code, install command.',
    inputSchema: objectSchema({ id: stringProp('Registered component id, e.g. button.') }, ['id']),
  },
  {
    name: 'search_tokens',
    description: 'Search SSOT design tokens by query/category(family)/tier. Returns CSS variable ids and resolved values; reference tokens as var(--atom-*), never copy values.',
    inputSchema: objectSchema({
      query: stringProp('Substring match on token id/path/value/role.'),
      category: stringProp('Token family filter.'),
      tier: stringProp('Token tier: palette, theme, or components.'),
      limit: { type: 'number', description: 'Maximum tokens to return (default 100).' },
    }),
  },
  {
    name: 'list_recipes',
    description: 'Purpose-first starting recipes (login, admin-list, settings, dashboard, mobile-list, mobile-detail) with required components.',
    inputSchema: objectSchema({}),
  },
  {
    name: 'get_recipe',
    description: 'One recipe in detail: template plan, required components, generated React code preview, install command.',
    inputSchema: objectSchema({ id: stringProp('Recipe id or alias, e.g. login.') }, ['id']),
  },
  {
    name: 'validate_plan',
    description: 'Validate a composition plan against the registered components/props/tokens. Returns structured errors with fix suggestions; raw values and off-system components are rejected.',
    inputSchema: objectSchema({ plan: planProp }, ['plan']),
  },
  {
    name: 'fix_plan',
    description: 'Apply only safe, unambiguous auto-fixes to a composition plan (aliases, case, var() token refs, unique did-you-mean) and report remaining errors.',
    inputSchema: objectSchema({ plan: planProp }, ['plan']),
  },
  {
    name: 'generate_code_from_plan',
    description: 'Generate code from a composition plan: format react (JSX importing registered components), html (pure semantic .atom-* markup), or vue (Vue 3 SFC). Only succeeds when the plan validates; otherwise returns structured errors and no code.',
    inputSchema: objectSchema(
      {
        plan: planProp,
        format: { type: 'string', enum: ['react', 'html', 'vue'], description: 'Output format: react (default), html, or vue.' },
      },
      ['plan'],
    ),
  },
  {
    name: 'audit_project',
    description: 'Audit the project: hardcoded color/spacing matches, WCAG AA contrast violations, unused tokens, and manifest drift.',
    inputSchema: objectSchema({
      targetDir: stringProp('Optional subdirectory (relative to the project) to scan for hardcoding.'),
    }),
  },

  {
    name: 'apply_theme',
    description: 'Apply a theme preset from tokens/tokens.json to the local project: recompiles css/atom-ui.css and resyncs manifest + AI instructions (applyGatewayTheme). dryRun previews without writing. Writes stay inside the project root.',
    inputSchema: objectSchema(
      {
        themeId: stringProp('Theme preset id (see get_project_status themePresets).'),
        dryRun: { type: 'boolean', description: 'Preview only; write nothing.' },
        targetDir: stringProp('Optional project subdirectory (relative, must stay inside the project).'),
      },
      ['themeId'],
    ),
  },
  {
    name: 'install_components',
    description: 'Install registered components (+ transitive dependencies) into components/ui and resync manifest + AI instructions. Existing files are kept unless force. dryRun previews without writing. Writes stay inside the project root.',
    inputSchema: objectSchema(
      {
        ids: { type: 'array', items: { type: 'string' }, description: 'Registered component ids, e.g. ["button", "input"].' },
        force: { type: 'boolean', description: 'Overwrite existing component files.' },
        dryRun: { type: 'boolean', description: 'Preview only; write nothing.' },
        targetDir: stringProp('Optional project subdirectory (relative, must stay inside the project).'),
      },
      ['ids'],
    ),
  },
  {
    name: 'run_doctor',
    description: 'Run the project doctor (SSOT/CSS link, tsconfig alias, manifest/AI drift, .mcp.json, component deps, WCAG contrast) as structured JSON. fix applies mechanical repairs; dryRun with fix reports wouldFix without writing.',
    inputSchema: objectSchema({
      fix: { type: 'boolean', description: 'Apply mechanical repairs, then re-check.' },
      dryRun: { type: 'boolean', description: 'With fix: report what would be repaired, write nothing.' },
      targetDir: stringProp('Optional project subdirectory (relative, must stay inside the project).'),
    }),
  },
];

export const MCP_RESOURCES: McpResourceDefinition[] = [
  {
    uri: 'atomsystem://manifest',
    name: 'AtomSystem manifest',
    description: 'Current atom.manifest.json contract (registered components, tokens, templates), regenerated from the live SSOT.',
    mimeType: 'application/json',
  },
  {
    uri: 'atomsystem://tokens',
    name: 'AtomSystem tokens (SSOT)',
    description: 'Current tokens/tokens.json design-token SSOT.',
    mimeType: 'application/json',
  },
  {
    uri: 'atomsystem://guidelines',
    name: 'AtomSystem AI guidelines',
    description: 'Generated AI instruction block (registered components/tokens/templates and design rules) as markdown.',
    mimeType: 'text/markdown',
  },
];

/** Run one tool against a freshly loaded project. Throws McpToolError on bad input. */
export function callMcpTool(
  cwd: string,
  name: string,
  args: Record<string, unknown> = {},
): { payload: unknown; isError: boolean } {
  const handler = handlers[name];
  if (!handler) {
    throw new McpToolError(
      `Unknown tool "${name}". Available tools: ${MCP_TOOLS.map((t) => t.name).join(', ')}`,
    );
  }
  const payload = handler(loadMcpProject(cwd), args ?? {});
  if (payload && typeof payload === 'object' && '__mcpError' in payload) {
    const { __mcpError: _marker, ...rest } = payload as Record<string, unknown>;
    return { payload: rest, isError: true };
  }
  return { payload, isError: false };
}

export function readMcpResource(
  cwd: string,
  uri: string,
): { uri: string; mimeType: string; text: string } {
  const project = loadMcpProject(cwd);
  switch (uri) {
    case 'atomsystem://manifest':
      return { uri, mimeType: 'application/json', text: `${JSON.stringify(project.manifest, null, 2)}\n` };
    case 'atomsystem://tokens': {
      const text = fs.existsSync(project.tokensPath)
        ? fs.readFileSync(project.tokensPath, 'utf-8')
        : `${JSON.stringify(project.tokens ?? {}, null, 2)}\n`;
      return { uri, mimeType: 'application/json', text };
    }
    case 'atomsystem://guidelines':
      return { uri, mimeType: 'text/markdown', text: renderAiInstructions(project.manifest) };
    default:
      throw new McpToolError(
        `Unknown resource "${uri}". Available resources: ${MCP_RESOURCES.map((r) => r.uri).join(', ')}`,
      );
  }
}

/** `.mcp.json` snippet for Cursor / Claude Code / Antigravity / Windsurf. */
export function mcpConfigSnippet(cwd?: string): Record<string, unknown> {
  return {
    mcpServers: {
      atomsystem: {
        command: 'npx',
        args: ['-y', 'atomsystem', 'mcp', ...(cwd ? [`--cwd=${cwd}`] : [])],
      },
    },
  };
}

/**
 * Merge the atomsystem server into an existing `.mcp.json`, preserving any
 * other servers the user already configured. Throws on malformed JSON
 * instead of overwriting it.
 */
export function mergeMcpConfig(existingText: string | null, cwd?: string): string {
  let existing: Record<string, unknown> = {};
  if (existingText && existingText.trim()) {
    const parsed: unknown = JSON.parse(existingText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new McpToolError('Existing .mcp.json is not a JSON object; refusing to overwrite it.');
    }
    existing = parsed as Record<string, unknown>;
  }
  const servers =
    existing.mcpServers && typeof existing.mcpServers === 'object' && !Array.isArray(existing.mcpServers)
      ? { ...(existing.mcpServers as Record<string, unknown>) }
      : {};
  servers.atomsystem = (mcpConfigSnippet(cwd).mcpServers as Record<string, unknown>).atomsystem;
  return `${JSON.stringify({ ...existing, mcpServers: servers }, null, 2)}\n`;
}

export function writeMcpConfig(cwd: string): { path: string; created: boolean } {
  const configPath = path.join(path.resolve(cwd), '.mcp.json');
  const existing = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf-8') : null;
  fs.writeFileSync(configPath, mergeMcpConfig(existing), 'utf-8');
  return { path: configPath, created: existing === null };
}
