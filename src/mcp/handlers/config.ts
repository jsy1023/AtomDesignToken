// .mcp.json snippet/merge/write helpers.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { blockedDestinations } from '../../../lib/services/destinationShape';
import { McpToolError } from './shared';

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
  if (existing.mcpServers !== undefined
    && (typeof existing.mcpServers !== 'object' || existing.mcpServers === null || Array.isArray(existing.mcpServers))) {
    // Replacing it with {} would silently discard the user's servers.
    throw new McpToolError('Existing .mcp.json mcpServers is not a JSON object; refusing to overwrite it.');
  }
  const servers = existing.mcpServers
    ? { ...(existing.mcpServers as Record<string, unknown>) }
    : {};
  servers.atomsystem = (mcpConfigSnippet(cwd).mcpServers as Record<string, unknown>).atomsystem;
  return `${JSON.stringify({ ...existing, mcpServers: servers }, null, 2)}\n`;
}

export function writeMcpConfig(cwd: string): { path: string; created: boolean } {
  // A directory at .mcp.json used to crash the read below with a raw
  // EISDIR message; name the blocked destination instead, like every
  // other writer, and write nothing.
  const blocked = blockedDestinations(path.resolve(cwd), ['.mcp.json']);
  if (blocked.length > 0) {
    throw new McpToolError(`Cannot write MCP config; blocked destination(s): ${blocked.join('; ')}. Nothing was written.`);
  }
  const configPath = path.join(path.resolve(cwd), '.mcp.json');
  const existing = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf-8') : null;
  fs.writeFileSync(configPath, mergeMcpConfig(existing), 'utf-8');
  return { path: configPath, created: existing === null };
}
