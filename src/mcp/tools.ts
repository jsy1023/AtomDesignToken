// MCP tool implementations. Every call re-reads the target project from
// disk (tokens/tokens.json, atom.manifest.json, templates/*.template.json)
// so a token saved in the local studio is visible to the AI agent without
// restarting the MCP server. All logic delegates to the existing engines;
// this module only adapts them to structured JSON payloads.
//
// Implementation split by domain under ./handlers/ (1219 Task 5); this
// facade keeps the public API and dispatch identical.

import fs from 'fs';
import { renderAiInstructions } from '../../lib/services/aiInstructions';
import {
  McpToolError,
  assertReadableSsot,
  loadMcpProject,
  type McpProject,
  type ToolHandler,
} from './handlers/shared';
import { readHandlers } from './handlers/readHandlers';
import { planHandlers } from './handlers/planHandlers';
import { executionHandlers } from './handlers/executionHandlers';
import { MCP_RESOURCES, MCP_TOOLS } from './handlers/definitions';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

export { McpToolError, assertPathInsideProject, loadMcpProject } from './handlers/shared';
export type { McpProject } from './handlers/shared';
export { MCP_RESOURCES, MCP_TOOLS } from './handlers/definitions';
export { mcpConfigSnippet, mergeMcpConfig, writeMcpConfig } from './handlers/config';

const handlers: Record<string, ToolHandler> = {
  ...readHandlers,
  ...planHandlers,
  ...executionHandlers,
};

const REGISTRY_DERIVED_TOOLS = new Set([
  'list_components',
  'get_component_spec',
  'search_tokens',
  'list_recipes',
  'get_recipe',
  'validate_plan',
  'fix_plan',
  'generate_code_from_plan',
]);

interface ArgSchema {
  type?: string;
  enum?: unknown[];
  items?: { type?: string };
  minimum?: number;
}

/**
 * Validate arguments against the advertised inputSchema before any handler
 * runs. The schemas declare additionalProperties: false and typed flags,
 * but nothing enforced them: a typo'd "dryrun" or a string dryRun "true"
 * was silently read as dryRun=false, so a preview call on a writing tool
 * (apply_theme / install_components / run_doctor) actually wrote files.
 */
export function validateMcpToolArgs(name: string, args: Record<string, unknown>): void {
  const definition = MCP_TOOLS.find((t) => t.name === name);
  if (!definition) return; // unknown-tool error below lists the real tools
  const properties = definition.inputSchema.properties as Record<string, ArgSchema>;
  const known = Object.keys(properties);
  for (const key of Object.keys(args)) {
    if (key in properties) continue;
    const near = nearestName(key, known);
    throw new McpToolError(
      `Unknown argument "${key}" for "${name}".${near ? ` Did you mean "${near}"?` : ''}` +
        (known.length > 0 ? ` Known arguments: ${known.join(', ')}.` : ` "${name}" takes no arguments.`),
    );
  }
  for (const key of definition.inputSchema.required ?? []) {
    if (args[key] === undefined) {
      throw new McpToolError(`"${key}" is required for "${name}".`);
    }
  }
  for (const [key, schema] of Object.entries(properties)) {
    const value = args[key];
    if (value === undefined) continue;
    const fail = (expected: string) => {
      throw new McpToolError(`"${key}" must be ${expected} for "${name}".`);
    };
    switch (schema.type) {
      case 'string':
        if (typeof value !== 'string') fail('a string');
        break;
      case 'boolean':
        if (typeof value !== 'boolean') fail('a boolean');
        break;
      case 'number':
      case 'integer':
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          fail(schema.type === 'integer' ? 'an integer' : 'a number');
        }
        if (schema.type === 'integer' && !Number.isInteger(value)) fail('an integer');
        if (schema.minimum !== undefined && (value as number) < schema.minimum) {
          fail(`${schema.type === 'integer' ? 'an integer' : 'a number'} >= ${schema.minimum}`);
        }
        break;
      case 'array':
        if (!Array.isArray(value)) fail('an array');
        if (
          schema.items?.type === 'string' &&
          (value as unknown[]).some((item) => typeof item !== 'string')
        ) {
          fail('an array of strings');
        }
        break;
      case 'object':
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          fail('an object');
        }
        break;
      default:
        break;
    }
    if (schema.enum && !schema.enum.includes(value)) {
      throw new McpToolError(
        `"${key}" value ${JSON.stringify(value)} is not supported for "${name}"; use one of: ${schema.enum.join(', ')}.`,
      );
    }
  }
}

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
  validateMcpToolArgs(name, args ?? {});
  const project = loadMcpProject(cwd);
  // Tools that present the registry/manifest as truth refuse a malformed
  // SSOT (baseline fallback would hide custom tokens/components).
  // get_project_status/audit_project report the files, run_doctor
  // diagnoses, feedback tools are registry-independent, and the writing
  // tools keep their own refusal messages.
  if (REGISTRY_DERIVED_TOOLS.has(name)) assertReadableSsot(project, name);
  const payload = handler(project, args ?? {});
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
      assertReadableSsot(project, uri);
      return { uri, mimeType: 'application/json', text: `${JSON.stringify(project.manifest, null, 2)}\n` };
    case 'atomsystem://tokens': {
      const text = fs.existsSync(project.tokensPath)
        ? decodeAuthoredText(fs.readFileSync(project.tokensPath))
        : `${JSON.stringify(project.tokens ?? {}, null, 2)}\n`;
      return { uri, mimeType: 'application/json', text };
    }
    case 'atomsystem://guidelines':
      assertReadableSsot(project, uri);
      return { uri, mimeType: 'text/markdown', text: renderAiInstructions(project.manifest) };
    default:
      throw new McpToolError(
        `Unknown resource "${uri}". Available resources: ${MCP_RESOURCES.map((r) => r.uri).join(', ')}`,
      );
  }
}

