import type http from 'http';
import {
  exportGatewayFigmaVariables,
  refreshGatewayManifest,
  writeGatewayMcpConfig,
} from '../studioGateway';
import { sendJson } from './security';

/**
 * Gateway Hub one-click actions (Sprint 2): `.mcp.json` create/merge,
 * manifest + AI-instruction refresh, and the DTCG/Figma Variables
 * download. The two POSTs write project files, so they inherit the
 * studio-wide origin guard in studioServer.ts: `Origin: null` (Figma
 * plugin / sandboxed iframes) and external origins get 403 before any
 * handler here runs. The download is a read.
 */
export function handleStudioGatewayRoutes(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  ctx: { cwd: string }
): boolean {
  const { cwd } = ctx;

  if (url.pathname === '/api/studio/gateway/mcp' && req.method === 'POST') {
    try {
      const result = writeGatewayMcpConfig(cwd);
      sendJson(res, 200, { success: true, created: result.created, gateway: result.status });
    } catch (err: unknown) {
      sendJson(res, 400, {
        success: false,
        error: err instanceof Error ? err.message : '.mcp.json write failed',
      });
    }
    return true;
  }

  if (url.pathname === '/api/studio/gateway/refresh-manifest' && req.method === 'POST') {
    try {
      const result = refreshGatewayManifest(cwd);
      sendJson(res, 200, {
        success: true,
        contentHash: result.contentHash,
        instructionsUpdated: result.instructionsUpdated,
        gateway: result.status,
      });
    } catch (err: unknown) {
      sendJson(res, 400, {
        success: false,
        error: err instanceof Error ? err.message : 'Manifest refresh failed',
      });
    }
    return true;
  }

  if (url.pathname === '/api/studio/gateway/figma-variables' && req.method === 'GET') {
    try {
      const exported = exportGatewayFigmaVariables(cwd);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="atom-figma-variables.json"',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      });
      res.end(`${JSON.stringify(exported, null, 2)}\n`);
    } catch (err: unknown) {
      sendJson(res, 400, {
        success: false,
        error: err instanceof Error ? err.message : 'Figma variables export failed',
      });
    }
    return true;
  }

  return false;
}
