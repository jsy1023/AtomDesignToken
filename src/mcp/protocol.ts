import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
// Zero-dependency MCP (Model Context Protocol) wire types: JSON-RPC 2.0
// frames over stdio, newline-delimited. Kept pure so the server, the CLI
// and tests share one definition of the protocol surface.

export const MCP_PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'] as const;
export const MCP_DEFAULT_PROTOCOL_VERSION = '2024-11-05';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export type JsonRpcResponse =
  | { jsonrpc: '2.0'; id: string | number | null; result: unknown }
  | { jsonrpc: '2.0'; id: string | number | null; error: JsonRpcError };

export const JSON_RPC_ERRORS = {
  parseError: -32700,
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  internalError: -32603,
} as const;

export function rpcResult(id: string | number | null, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result };
}

export function rpcError(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: data === undefined ? { code, message } : { code, message, data } };
}

/** Parse one newline-delimited frame; returns null for blank lines. */
export function parseJsonRpcFrame(line: string): JsonRpcRequest | JsonRpcResponse | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  let parsed: unknown;
  try {
    // Strict: a duplicated "name"/"method" key must not silently
    // turn a read tool call into a write tool (last-wins).
    parsed = parseJsonStrict(trimmed);
  } catch (err) {
    return rpcError(null, JSON_RPC_ERRORS.parseError, `Parse error: ${err instanceof Error ? err.message : 'frame is not valid JSON.'}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return rpcError(null, JSON_RPC_ERRORS.invalidRequest, 'Invalid Request: frame must be a JSON object.');
  }
  const frame = parsed as Record<string, unknown>;
  if (frame.jsonrpc !== '2.0' || typeof frame.method !== 'string' || !frame.method) {
    const id = typeof frame.id === 'string' || typeof frame.id === 'number' ? frame.id : null;
    return rpcError(id, JSON_RPC_ERRORS.invalidRequest, 'Invalid Request: expected { jsonrpc: "2.0", method: string }.');
  }
  return {
    jsonrpc: '2.0',
    id: typeof frame.id === 'string' || typeof frame.id === 'number' ? frame.id : undefined,
    method: frame.method,
    params:
      frame.params && typeof frame.params === 'object' && !Array.isArray(frame.params)
        ? (frame.params as Record<string, unknown>)
        : undefined,
  };
}

export function isJsonRpcResponse(
  frame: JsonRpcRequest | JsonRpcResponse,
): frame is JsonRpcResponse {
  return 'result' in frame || 'error' in frame;
}

/** A notification carries no id and must never be answered. */
export function isNotification(request: JsonRpcRequest): boolean {
  return request.id === undefined;
}

export function negotiateProtocolVersion(requested: unknown): string {
  return typeof requested === 'string' &&
    (MCP_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
    ? requested
    : MCP_DEFAULT_PROTOCOL_VERSION;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
  };
}

export interface McpPromptDefinition {
  name: string;
  description: string;
  arguments?: Array<{ name: string; description: string; required?: boolean }>;
}

export interface McpResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

/** Tool results carry structured JSON as text content, per MCP convention. */
export function toolResult(payload: unknown, isError = false): Record<string, unknown> {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    ...(isError ? { isError: true } : {}),
  };
}
