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
import { COMPONENT_DEPS, transitiveComponentDeps } from '../../lib/services/componentDeps';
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
      ? scanAndRefactorDirectory(scanRoot, { fix: false })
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
