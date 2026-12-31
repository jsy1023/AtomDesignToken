// MCP tool/resource definitions advertised to clients.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import type { McpResourceDefinition, McpToolDefinition } from '../protocol';
import { RECIPES } from '../../../lib/services/recipes';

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
    description: 'List registered components with props/variants/types/statuses/slots; local components also carry their recorded contract (origin, requiredProps, propTypes, propOptions, nonScalarProps) that plan validation enforces. Filter by category, query, or installedOnly.',
    inputSchema: objectSchema({
      category: stringProp('Component category filter, e.g. form, feedback, navigation.'),
      query: stringProp('Substring match on component id/name/category.'),
      installedOnly: { type: 'boolean', description: 'Only components already installed in the project.' },
    }),
  },
  {
    name: 'get_component_spec',
    description: 'Full spec for one component: props/variants/types/statuses/slots, bound tokens with resolved values, dependencies, example plan + React code, install command. Check the returned warnings (not-installed components, missing tsconfig @/* alias) before writing the example code.',
    inputSchema: objectSchema({ id: stringProp('Registered component id, e.g. button.') }, ['id']),
  },
  {
    name: 'search_tokens',
    description: 'Search SSOT design tokens by query/category(family)/tier. Returns CSS variable ids and resolved values; reference tokens as var(--atom-*), never copy values.',
    inputSchema: objectSchema({
      query: stringProp('Substring match on token id/path/value/role.'),
      category: stringProp('Token family filter.'),
      tier: { type: 'string', enum: ['palette', 'theme', 'components'], description: 'Token tier: palette, theme, or components.' },
      limit: { type: 'integer', minimum: 1, description: 'Maximum tokens to return (default 100).' },
    }),
  },
  {
    name: 'list_recipes',
    description: `Purpose-first starting recipes (${RECIPES.map((r) => r.id).join(', ')}) with required components.`,
    inputSchema: objectSchema({}),
  },
  {
    name: 'get_recipe',
    description: 'One recipe in detail: template plan, required components, generated React code preview, install command. Check the returned warnings (not-installed components, missing tsconfig @/* alias) before writing the generated code.',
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
    description: 'Generate code from a composition plan: format react (JSX importing registered components), html (pure semantic .atom-* markup), or vue (Vue 3 SFC). Only succeeds when the plan validates; otherwise returns structured errors and no code. Check the returned warnings (not-installed components, missing tsconfig @/* alias) before writing the code.',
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
    description: 'Audit the project: hardcoded color/spacing matches, Anti-AI-Slop findings (slopFindings: gradient/glow/decorative shadow/hover lift/nested card/cliche copy), WCAG AA contrast violations, unused tokens, and manifest drift.',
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
    description: 'Install registered components (+ transitive dependencies) into components/ui and resync manifest + AI instructions. Existing files are kept unless force. Result includes missingPackages: packages the copied components import but the project has not declared (install them before building). dryRun previews without writing. Writes stay inside the project root.',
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
  {
    name: 'record_judgment',
    description: 'Record a human approve/reject judgment (with reason tags) for a generated plan/design into the project-local log .atomsystem/judgments.json, and return the aggregated feedback report. Repeated rejection reasons become rule-improvement proposals; nothing is auto-applied.',
    inputSchema: objectSchema(
      {
        subject: stringProp('Judged artifact name, e.g. the plan/template/screen id.'),
        decision: { type: 'string', enum: ['approve', 'reject'], description: 'Human decision.' },
        reasons: { type: 'array', items: { type: 'string' }, description: 'Reason tags, e.g. ["spacing-too-tight"].' },
        components: { type: 'array', items: { type: 'string' }, description: 'Registered component ids involved.' },
        tokens: { type: 'array', items: { type: 'string' }, description: 'Token ids involved, e.g. ["--atom-space-2"].' },
        errorCodes: { type: 'array', items: { type: 'string' }, description: 'Validation error codes present when judged.' },
        note: stringProp('Free-form note kept verbatim for the human reviewer.'),
        targetDir: stringProp('Optional project subdirectory (relative, must stay inside the project).'),
      },
      ['subject', 'decision'],
    ),
  },
  {
    name: 'get_feedback_report',
    description: 'Aggregate the project judgment log (.atomsystem/judgments.json) into approval rate, rejection reasons, and rule-improvement proposals for signals repeated at least threshold times (default 2).',
    inputSchema: objectSchema({
      threshold: { type: 'integer', minimum: 1, description: 'Minimum repetitions before a signal becomes a proposal (default 2).' },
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
