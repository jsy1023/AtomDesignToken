// Built-in MCP server: zero-dependency stdio JSON-RPC 2.0.
// stdout carries ONLY protocol frames; every log line goes to stderr so
// the host agent's parser never sees polluted output.

import { ATOM_VERSION } from '../../lib/version';
import {
  JSON_RPC_ERRORS,
  isJsonRpcResponse,
  isNotification,
  negotiateProtocolVersion,
  parseJsonRpcFrame,
  rpcError,
  rpcResult,
  toolResult,
  type JsonRpcRequest,
  type JsonRpcResponse,
} from './protocol';
import { MCP_PROMPTS, McpPromptError, getMcpPrompt } from './prompts';
import { MCP_RESOURCES, MCP_TOOLS, McpToolError, callMcpTool, loadMcpProject, readMcpResource } from './tools';
import { RECIPES } from '../../lib/services/recipes';

export interface McpServerOptions {
  cwd: string;
  /** Sink for protocol frames (defaults to process.stdout). */
  write?: (line: string) => void;
  /** Sink for diagnostics (defaults to process.stderr). */
  log?: (line: string) => void;
}

export class McpServer {
  private readonly cwd: string;
  private readonly write: (line: string) => void;
  private readonly log: (line: string) => void;
  private buffer = '';

  constructor(options: McpServerOptions) {
    this.cwd = options.cwd;
    this.write = options.write ?? ((line) => process.stdout.write(line));
    this.log = options.log ?? ((line) => process.stderr.write(line));
  }

  /** Feed a chunk of stdin; complete newline-delimited frames are handled. */
  feed(chunk: string): void {
    this.buffer += chunk;
    let newline = this.buffer.indexOf('\n');
    while (newline >= 0) {
      const line = this.buffer.slice(0, newline);
      this.buffer = this.buffer.slice(newline + 1);
      this.handleLine(line);
      newline = this.buffer.indexOf('\n');
    }
  }

  /** Flush a trailing frame without a final newline (EOF). */
  flush(): void {
    if (this.buffer.trim()) this.handleLine(this.buffer);
    this.buffer = '';
  }

  handleLine(line: string): void {
    const frame = parseJsonRpcFrame(line);
    if (frame === null) return;
    if (isJsonRpcResponse(frame)) {
      this.emit(frame);
      return;
    }
    const response = this.handleRequest(frame);
    if (response) this.emit(response);
  }

  private emit(response: JsonRpcResponse): void {
    this.write(`${JSON.stringify(response)}\n`);
  }

  handleRequest(request: JsonRpcRequest): JsonRpcResponse | null {
    if (isNotification(request)) {
      // notifications/initialized, notifications/cancelled, …: never answer.
      return null;
    }
    const id = request.id ?? null;
    const params = request.params ?? {};
    try {
      switch (request.method) {
        case 'initialize':
          return rpcResult(id, {
            protocolVersion: negotiateProtocolVersion(params.protocolVersion),
            capabilities: { tools: {}, resources: {}, prompts: {} },
            serverInfo: { name: 'atomsystem', version: ATOM_VERSION },
            instructions:
              'AtomSystem design-system gateway. Use list_components/search_tokens/list_recipes to discover the registered system, validate_plan before generating UI, and generate_code_from_plan for code. Execution tools apply_theme/install_components/run_doctor support dryRun and only write inside the project. Workflow prompts: build_screen_from_recipe, build_homepage, audit_and_fix_hardcoding, switch_project_theme. Never invent components or hardcode token values.',
          });
        case 'ping':
          return rpcResult(id, {});
        case 'tools/list':
          return rpcResult(id, { tools: MCP_TOOLS });
        case 'tools/call': {
          const name = params.name;
          if (typeof name !== 'string' || !name) {
            return rpcError(id, JSON_RPC_ERRORS.invalidParams, 'tools/call requires a tool "name".');
          }
          // A non-object "arguments" used to be coerced to {}, silently
          // dropping the caller's intent (e.g. run_doctor "fix" ran a
          // read-only check and reported success).
          if (
            params.arguments !== undefined &&
            (typeof params.arguments !== 'object' ||
              params.arguments === null ||
              Array.isArray(params.arguments))
          ) {
            return rpcResult(
              id,
              toolResult({ error: 'tools/call "arguments" must be an object.' }, true),
            );
          }
          const args = (params.arguments ?? {}) as Record<string, unknown>;
          try {
            const { payload, isError } = callMcpTool(this.cwd, name, args);
            return rpcResult(id, toolResult(payload, isError));
          } catch (err) {
            if (err instanceof McpToolError) {
              return rpcResult(id, toolResult({ error: err.message }, true));
            }
            throw err;
          }
        }
        case 'prompts/list':
          return rpcResult(id, { prompts: MCP_PROMPTS });
        case 'prompts/get': {
          const name = params.name;
          if (typeof name !== 'string' || !name) {
            return rpcError(id, JSON_RPC_ERRORS.invalidParams, 'prompts/get requires a prompt "name".');
          }
          if (
            params.arguments !== undefined &&
            (typeof params.arguments !== 'object' ||
              params.arguments === null ||
              Array.isArray(params.arguments))
          ) {
            return rpcError(
              id,
              JSON_RPC_ERRORS.invalidParams,
              'prompts/get "arguments" must be an object.',
            );
          }
          const promptArgs = (params.arguments ?? {}) as Record<string, unknown>;
          try {
            // Live SSOT context, re-read per get like every tool call.
            const project = loadMcpProject(this.cwd);
            const tokens = project.tokens as
              | { theme?: { activeThemeId?: unknown; presets?: Record<string, unknown> } }
              | null;
            return rpcResult(
              id,
              getMcpPrompt(name, promptArgs, {
                componentCount: project.manifest.components.length,
                tokenCount: project.manifest.tokens.ids.length,
                themePresetCount: Object.keys(tokens?.theme?.presets ?? {}).length,
                activeThemeId:
                  typeof tokens?.theme?.activeThemeId === 'string' ? tokens.theme.activeThemeId : null,
                recipeIds: RECIPES.map((r) => r.id),
                malformedSsotFiles: project.malformedSsotFiles,
                ssotReferenceIssues: project.ssotReferenceIssues,
                semanticPresetDivergence: project.semanticPresetDivergence,
                specErrors: project.specErrors,
              }),
            );
          } catch (err) {
            if (err instanceof McpPromptError) {
              return rpcError(id, JSON_RPC_ERRORS.invalidParams, err.message);
            }
            throw err;
          }
        }
        case 'resources/list':
          return rpcResult(id, { resources: MCP_RESOURCES });
        case 'resources/read': {
          const uri = params.uri;
          if (typeof uri !== 'string' || !uri) {
            return rpcError(id, JSON_RPC_ERRORS.invalidParams, 'resources/read requires a "uri".');
          }
          try {
            return rpcResult(id, { contents: [readMcpResource(this.cwd, uri)] });
          } catch (err) {
            if (err instanceof McpToolError) {
              return rpcError(id, JSON_RPC_ERRORS.invalidParams, err.message);
            }
            throw err;
          }
        }
        default:
          return rpcError(
            id,
            JSON_RPC_ERRORS.methodNotFound,
            `Method not found: ${request.method}. Supported: initialize, ping, tools/list, tools/call, prompts/list, prompts/get, resources/list, resources/read.`,
          );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.log(`[atomsystem mcp] ${request.method} failed: ${message}\n`);
      return rpcError(id, JSON_RPC_ERRORS.internalError, `Internal error: ${message}`);
    }
  }
}

/** Run the stdio server until stdin closes. */
export function startMcpServer(cwd: string): McpServer {
  const server = new McpServer({ cwd });
  // Host closed the pipe: exit quietly instead of crashing with EPIPE.
  process.stdout.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EPIPE') process.exit(0);
    throw err;
  });
  process.stderr.write(`[atomsystem mcp] serving ${cwd} over stdio (stdout is protocol-only)\n`);
  process.stdin.setEncoding('utf-8');
  process.stdin.on('data', (chunk: string) => server.feed(chunk));
  process.stdin.on('end', () => server.flush());
  return server;
}
