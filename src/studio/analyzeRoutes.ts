import type http from 'http';
import { analyzeProject, importAnalyzedProject, tokenizeComponentSource } from '../projectAnalyzer';
import { readRequestBody, sendJson } from './security';
import { validateAnalyzePayload, validateImportPayload, validateTokenizePayload } from './payloadShape';
import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';

// Analyze / tokenize / import write endpoints for the local studio.
// Extracted from studioServer.ts so the server module stays under the
// 500-line gate (1219 Task 5) as destination-shape guards grow the
// remaining write endpoints. Returns true when the route was handled.
export async function handleStudioAnalyzeRoutes(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  cwd: string
): Promise<boolean> {
  // 4.5. Analyze existing project code & import selected tokens/components into SSOT
  if (url.pathname === '/api/studio/analyze' && req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = raw.trim() ? (parseJsonStrict(raw) as any) : {};
      const shapeError = validateAnalyzePayload(body);
      if (shapeError) { sendJson(res, 400, { success: false, error: shapeError }); return true; }
      const report = analyzeProject(cwd, {
        targetPath: typeof body.targetPath === 'string' ? body.targetPath : undefined,
        files: Array.isArray(body.files) ? body.files : undefined,
      });
      sendJson(res, 200, { success: true, report });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Analyze failed';
      sendJson(res, 400, { success: false, error: msg });
    }
    return true;
  }

  if (url.pathname === '/api/studio/tokenize' && req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = parseJsonStrict(raw || '{}') as any;
      const shapeError = validateTokenizePayload(body);
      if (shapeError) { sendJson(res, 400, { success: false, error: shapeError }); return true; }
      if (typeof body.content !== 'string') {
        sendJson(res, 400, { success: false, error: 'Missing content string.' });
        return true;
      }
      const result = tokenizeComponentSource(body.content, body.customReplacements);
      sendJson(res, 200, { success: true, ...result });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tokenize failed';
      sendJson(res, 400, { success: false, error: msg });
    }
    return true;
  }

  if (url.pathname === '/api/studio/import' && req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = parseJsonStrict(raw || '{}') as any;
      const shapeError = validateImportPayload(body);
      if (shapeError) { sendJson(res, 400, { success: false, errors: [shapeError] }); return true; }
      const result = importAnalyzedProject(cwd, {
        confineToProject: true,
        themeName: body.themeName,
        brandColor: body.brandColor,
        specs: Array.isArray(body.specs) ? (body.specs as any) : [],
        targetPath: typeof body.targetPath === 'string' ? body.targetPath : undefined,
        registerToStudio: body.registerToStudio !== false,
        applyToSourceFiles: Boolean(body.applyToSourceFiles),
        targetFiles: Array.isArray(body.targetFiles) ? body.targetFiles : undefined,
        customReplacements:
          body.customReplacements && typeof body.customReplacements === 'object'
            ? body.customReplacements
            : undefined,
        sourceSnippets: Array.isArray(body.sourceSnippets) ? body.sourceSnippets : undefined,
      });
      sendJson(res, result.success ? 200 : 400, result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Import failed';
      sendJson(res, 400, { success: false, errors: [msg] });
    }
    return true;
  }

  return false;
}
