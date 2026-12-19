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
  loadMcpProject,
  type McpProject,
  type ToolHandler,
} from './handlers/shared';
import { readHandlers } from './handlers/readHandlers';
import { planHandlers } from './handlers/planHandlers';
import { executionHandlers } from './handlers/executionHandlers';
import { MCP_RESOURCES, MCP_TOOLS } from './handlers/definitions';

export { McpToolError, assertPathInsideProject, loadMcpProject } from './handlers/shared';
export type { McpProject } from './handlers/shared';
export { MCP_RESOURCES, MCP_TOOLS } from './handlers/definitions';
export { mcpConfigSnippet, mergeMcpConfig, writeMcpConfig } from './handlers/config';

const handlers: Record<string, ToolHandler> = {
  ...readHandlers,
  ...planHandlers,
  ...executionHandlers,
};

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

