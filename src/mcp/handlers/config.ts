// .mcp.json snippet/merge/write helpers.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { writeBlockedDestinations } from '../../../lib/services/destinationShape';
import { evaluateAtomsystemMcpEntry } from '../../../lib/services/mcpConfigEntry';
import { McpToolError } from './shared';
import { decodeAuthoredText, parseJsonStrict } from '../../../packages/figma-plugin/src/strictJson';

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

export interface MergeMcpConfigOptions {
  /** Project directory the entry must launch the server for. */
  cwd?: string;
  /** Pin `--cwd=<cwd>` into a newly written entry, like --print-config. */
  pinCwd?: boolean;
}

export interface MergeMcpConfigResult {
  text: string;
  /** A valid existing atomsystem entry was kept instead of replaced. */
  keptExisting: boolean;
}

/**
 * Merge the atomsystem server into an existing `.mcp.json`, preserving any
 * other servers the user already configured. Throws on malformed JSON
 * instead of overwriting it.
 *
 * A valid existing atomsystem entry is kept as-is: doctor passes a
 * customized entry (pnpm dlx, pinned version, --cwd pin, env) as healthy
 * wiring, but replacing it wholesale with the generic npx snippet made
 * re-running `init --mcp` / `mcp --write-config` silently drop the pin,
 * the package-manager choice, and env behind a "merged" success. Only an
 * entry that does not launch this project's server — the doctor repair
 * case — is replaced.
 */
export function mergeMcpConfigDetailed(
  existingText: string | null,
  options?: MergeMcpConfigOptions,
): MergeMcpConfigResult {
  let existing: Record<string, unknown> = {};
  if (existingText && existingText.trim()) {
    // Duplicated keys (e.g. two mcpServers blocks) would drop the first
    // block's servers on the merge rewrite; refuse and preserve the file.
    let parsed: unknown;
    try {
      parsed = parseJsonStrict(existingText);
    } catch (error) {
      throw new McpToolError(
        `Existing .mcp.json cannot be merged safely: ${error instanceof Error ? error.message : String(error)} Refusing to overwrite it.`
      );
    }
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
  const projectDir = options?.cwd ?? process.cwd();
  if (
    servers.atomsystem !== undefined
    && evaluateAtomsystemMcpEntry(servers.atomsystem, projectDir).ok
  ) {
    return {
      text: `${JSON.stringify({ ...existing, mcpServers: servers }, null, 2)}\n`,
      keptExisting: true,
    };
  }
  servers.atomsystem = (
    mcpConfigSnippet(options?.pinCwd ? projectDir : undefined).mcpServers as Record<string, unknown>
  ).atomsystem;
  return {
    text: `${JSON.stringify({ ...existing, mcpServers: servers }, null, 2)}\n`,
    keptExisting: false,
  };
}

export function mergeMcpConfig(existingText: string | null, options?: MergeMcpConfigOptions): string {
  return mergeMcpConfigDetailed(existingText, options).text;
}

export function writeMcpConfig(
  cwd: string,
  options?: { pinCwd?: boolean },
): { path: string; created: boolean; keptExisting: boolean } {
  // A directory at .mcp.json used to crash the read below with a raw
  // EISDIR message; name the blocked destination instead, like every
  // other writer, and write nothing.
  const blocked = writeBlockedDestinations(path.resolve(cwd), ['.mcp.json']);
  if (blocked.length > 0) {
    throw new McpToolError(`Cannot write MCP config; blocked destination(s): ${blocked.join('; ')}. Nothing was written.`);
  }
  const configPath = path.join(path.resolve(cwd), '.mcp.json');
  const existing = fs.existsSync(configPath) ? decodeAuthoredText(fs.readFileSync(configPath)) : null;
  const merged = mergeMcpConfigDetailed(existing, { cwd: path.resolve(cwd), pinCwd: options?.pinCwd });
  // Keeping a valid entry must not even reformat the user's file.
  if (!merged.keptExisting) {
    fs.writeFileSync(configPath, merged.text, 'utf-8');
  }
  return { path: configPath, created: existing === null, keptExisting: merged.keptExisting };
}
