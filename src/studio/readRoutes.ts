import fs from 'fs';
import path from 'path';
import type http from 'http';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
} from '../../lib/services/studioRegistryServer';
import {
  buildComponentPreviewHtml,
  resolveProjectComponentFile,
} from '../componentPreviewBundler';
import {
  buildAtomManifest,
  checkManifestDrift,
  collectResolvedTokenValues,
} from '../../lib/services/atomManifest';
import { buildComponentTokenUsage } from '../../lib/services/componentTokenUsage';
import { EXAMPLE_COMPOSITION_PLAN } from '../../packages/figma-plugin/src/compositionPlan';
import { aiInstructionsStatus } from '../../lib/services/aiInstructions';
import { buildComponentPreviewList } from '../../lib/services/studioPreviews';
import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import {
  parseTokenSearchQuery,
  searchStudioTokens,
  TokenSearchQueryError,
} from '../../lib/services/studioTokenSearch';
import { buildStudioGatewayStatus, recordFigmaManifestPing } from '../studioGateway';
import {
  formatJudgmentLines,
  JUDGMENT_LOG_RELATIVE_PATH,
  readJudgmentLog,
  summarizeJudgments,
} from '../../lib/services/judgmentFeedback';
import { sendJson } from './security';
import { invalidComponentIds } from '../../lib/services/legacySpecMigration';

export interface StudioReadContext {
  cwd: string;
  tokenJsonPath: string;
  readProjectFile: (cwd: string, file: string) => string | null;
  /** Actual bound port, for the Gateway Hub "running" badge. */
  getPort?: () => number | null;
}

/**
 * Read-only studio GET routes (manifest, templates, tokens, gateway,
 * feedback, registry, previews). Returns true when the request was
 * handled. Write endpoints stay in studioServer.ts so the localhost
 * origin guard for file-writing routes remains in one place.
 */
export function handleStudioReadRoutes(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  ctx: StudioReadContext
): boolean {
  const { cwd, tokenJsonPath, readProjectFile } = ctx;
  // Static project fonts for sandboxed previews: CSS @font-face with
  // url(/fonts/...) fails CORS from the opaque-origin iframe unless
  // served with Access-Control-Allow-Origin: *.
  if (req.method === 'GET' && url.pathname.startsWith('/fonts/')) {
    // Origin "null" reaches this route, and that is any sandboxed
    // iframe on any site — so serve only font files that really live
    // inside a fonts dir. A malformed percent-encoding must 404, not
    // throw out of the request handler and hang the studio; a symlink
    // inside fonts/ must not escape to arbitrary project files; a
    // non-font file sitting in fonts/ is not a public asset.
    let rel: string | null = null;
    try {
      rel = decodeURIComponent(url.pathname.slice('/fonts/'.length));
    } catch {
      rel = null;
    }
    const types: Record<string, string> = {
      '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
      '.otf': 'font/otf', '.eot': 'application/vnd.ms-fontobject', '.css': 'text/css; charset=utf-8',
    };
    const contentType = rel ? types[path.extname(rel).toLowerCase()] : undefined;
    if (rel && contentType) {
      for (const base of [path.join(cwd, 'public', 'fonts'), path.join(cwd, 'fonts')]) {
        const file = path.resolve(base, rel);
        if (!file.startsWith(path.resolve(base) + path.sep)) continue;
        try {
          const realBase = fs.realpathSync(base);
          const realFile = fs.realpathSync(file);
          if (!realFile.startsWith(realBase + path.sep)) continue;
          if (!fs.statSync(realFile).isFile()) continue;
          res.writeHead(200, {
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=86400',
          });
          res.end(fs.readFileSync(realFile));
          return true;
        } catch {
          continue;
        }
      }
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end('Font not found');
    return true;
  }
  // Registry-derived reads refuse a malformed SSOT instead of serving the
  // baseline registry as the project's truth (custom components/tokens
  // silently vanished behind 200 success). Gateway/feedback/preview-frame
  // are not registry-derived: gateway reports the file, the rest stay up.
  const REGISTRY_DERIVED = new Set([
    '/api/studio/manifest',
    '/api/studio/instructions',
    '/api/studio/templates',
    '/api/studio/tokens',
    '/api/studio/component-tokens',
    '/api/studio/registry',
    '/api/studio/component-previews',
    '/api/tokens',
  ]);
  if (req.method === 'GET' && REGISTRY_DERIVED.has(url.pathname)) {
    const malformedSsotFiles = findMalformedSsotFiles(cwd);
    if (malformedSsotFiles.length > 0) {
      sendJson(res, 409, {
        success: false,
        error: malformedSsotMessage(malformedSsotFiles),
        malformedSsotFiles,
      });
      return true;
    }
  }
  // 0. Manifest contract + drift status (studio <-> project <-> templates)
  if (url.pathname === '/api/studio/manifest' && req.method === 'GET') {
    // Origin "null" is the Figma plugin (the studio UI is same-origin):
    // record it so the Gateway Hub can honestly show last plugin contact.
    if (req.headers.origin === 'null') recordFigmaManifestPing(cwd);
    try {
      const loaded = loadProjectRegistry(cwd);
      // Partial success: one invalid spec used to refuse the whole
      // manifest, so every valid component was blocked from Figma sync
      // too. Serve the manifest built from the valid components and
      // name the quarantined ones; the invalid entries themselves are
      // still never synced.
      const invalidIds = invalidComponentIds(loaded.specErrors, loaded.registry.components);
      const registry = invalidIds.length
        ? {
            ...loaded.registry,
            components: loaded.registry.components.filter(
              (c) => !invalidIds.includes(c.id)
            ),
          }
        : loaded.registry;
      const drift = checkManifestDrift(cwd, registry);
      const { manifest } = buildAtomManifest(cwd, registry);
      sendJson(res, 200, {
        success: true,
        manifest,
        drift,
        specErrors: loaded.specErrors,
        invalidComponentIds: invalidIds,
        migrationFixes: loaded.migrationFixes,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      sendJson(res, 500, { success: false, error: msg });
    }
    return true;
  }
  if (url.pathname === '/api/studio/instructions' && req.method === 'GET') {
    try {
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      sendJson(res, 200, {
        success: true,
        instructions: aiInstructionsStatus(manifest, (f) => readProjectFile(cwd, f)),
        manifestContentHash: manifest.contentHash,
      });
    } catch (err: unknown) {
      sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // 0.5 Templates from manifest + composition plan validation (studio <-> AI plan)
  if (url.pathname === '/api/studio/templates' && req.method === 'GET') {
    try {
      const { registry } = loadProjectRegistry(cwd);
      const { manifest, templateErrors } = buildAtomManifest(cwd, registry);
      sendJson(res, 200, {
        success: true,
        templates: manifest.templates,
        templateErrors,
        examplePlan: EXAMPLE_COMPOSITION_PLAN,
        manifestContentHash: manifest.contentHash,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      sendJson(res, 500, { success: false, error: msg });
    }
    return true;
  }
  // 0.6 Token search/filter over the SSOT (q, tier, type, family, used, limit, offset)
  if (url.pathname === '/api/studio/tokens' && req.method === 'GET') {
    try {
      const ssot = parseJsonStrict(fs.readFileSync(tokenJsonPath));
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      const result = searchStudioTokens(ssot, manifest, parseTokenSearchQuery(url.searchParams));
      sendJson(res, 200, { success: true, ...result, manifestContentHash: manifest.contentHash });
    } catch (err: unknown) {
      // A malformed filter is the caller's error (400), not a server
      // fault; it must not fall back to an unfiltered 200 either.
      const status = err instanceof TokenSearchQueryError ? 400 : 500;
      sendJson(res, status, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // 0.7 Per-component token usage from manifest bindings: token name,
  // resolved SSOT value, and where used (variant · property sites).
  // ?component=<id> narrows to one component (404 when unknown).
  if (url.pathname === '/api/studio/component-tokens' && req.method === 'GET') {
    try {
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      const all = buildComponentTokenUsage(manifest, collectResolvedTokenValues(cwd));
      const componentId = url.searchParams.get('component');
      if (componentId) {
        const component = all.find((c) => c.id === componentId);
        if (!component) {
          sendJson(res, 404, { success: false, error: `Unknown component: ${componentId}` });
          return true;
        }
        sendJson(res, 200, {
          success: true,
          components: [component],
          manifestContentHash: manifest.contentHash,
        });
        return true;
      }
      sendJson(res, 200, {
        success: true,
        components: all,
        manifestContentHash: manifest.contentHash,
      });
    } catch (err: unknown) {
      sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // 0.8 Gateway Hub: SSOT files + Figma registry + MCP config + themes
  // in one read; theme apply is a local-only write (localhost origin
  // required by the CORS guard above, like every file-writing endpoint).
  if (url.pathname === '/api/studio/gateway' && req.method === 'GET') {
    try {
      sendJson(res, 200, {
        success: true,
        gateway: buildStudioGatewayStatus(cwd, { port: ctx.getPort?.() ?? null }),
      });
    } catch (err: unknown) {
      sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // 0.9 Judgment feedback loop: GET aggregates the project-local log
  // (.atomsystem/judgments.json); POST appends one approve/reject
  // judgment. POST writes a project file, so the CORS guard above
  // already restricts it to a localhost origin (Origin "null" only
  // reaches the Figma plugin pulls and plan validation).
  if (url.pathname === '/api/studio/feedback' && req.method === 'GET') {
    try {
      // Same silent-fallback trap as the token filters: threshold=abc
      // or 1.5 used to quietly become the default/floored value.
      const rawThreshold = url.searchParams.get('threshold');
      if (rawThreshold !== null && !/^[1-9]\d*$/.test(rawThreshold.trim())) {
        sendJson(res, 400, {
          success: false,
          error: `"threshold" must be an integer of 1 or more, got "${rawThreshold}".`,
        });
        return true;
      }
      const threshold = rawThreshold === null ? undefined : Number(rawThreshold);
      const log = readJudgmentLog(cwd);
      const report = summarizeJudgments(log.judgments, { threshold });
      sendJson(res, 200, {
        success: true,
        path: JUDGMENT_LOG_RELATIVE_PATH,
        exists: log.exists,
        errors: log.errors,
        judgments: log.judgments,
        report,
        lines: formatJudgmentLines(report),
      });
    } catch (err: unknown) {
      sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // 1. SSOT Studio Registry API
  if (url.pathname === '/api/studio/registry' && req.method === 'GET') {
    try {
      const result = loadProjectRegistry(cwd);
      // Project identity for the Studio top bar: designers running
      // several studios must see which project this one edits.
      let projectName = path.basename(cwd);
      try {
        const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf-8'));
        if (typeof pkg?.name === 'string' && pkg.name) projectName = pkg.name;
      } catch { /* folder name fallback */ }
      sendJson(res, 200, {
        ...result,
        project: { name: projectName, folder: path.basename(cwd) },
        syncedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      sendJson(res, 500, { error: msg });
    }
    return true;
  }
  if (url.pathname === '/api/studio/component-previews' && req.method === 'GET') {
    try {
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      sendJson(res, 200, {
        success: true,
        ...buildComponentPreviewList(manifest, (component) =>
          resolveProjectComponentFile(cwd, component.id, component)
        ),
      });
    } catch (err: unknown) {
      sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
    }
    return true;
  }
  // Manifest entry for a preview id, when the registry loads: carries
  // the real sourcePath/exportName so nested local components and
  // acronym exports preview at all. Preview routes stay up on a
  // malformed SSOT, so a failed lookup falls back to the flat search.
  const previewHintFor = (compId: string) => {
    try {
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      return manifest.components.find((c) => c.id === compId);
    } catch {
      return undefined;
    }
  };
  if (url.pathname === '/api/studio/component-preview-meta' && req.method === 'GET') {
    const compId = url.searchParams.get('component') || '';
    const resolved = resolveProjectComponentFile(cwd, compId, previewHintFor(compId));
    sendJson(res, 200, {
      available: Boolean(resolved),
      relPath: resolved?.relPath || null,
    });
    return true;
  }
  if (url.pathname === '/api/studio/preview-frame' && req.method === 'GET') {
    const compId = url.searchParams.get('component') || '';
    const preview = buildComponentPreviewHtml(cwd, compId, previewHintFor(compId));
    if (!preview) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Component source file not found in project');
      return true;
    }
    // The preview bundles and runs arbitrary project component code
    // (AI-submitted or cloned). Serve it as an opaque-origin sandboxed
    // document so rendering a preview cannot call the studio write APIs
    // with the studio's own origin; its fetches carry Origin "null" and
    // only the read-only allowlist answers. postMessage height/props
    // updates still work across the sandbox.
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Content-Security-Policy': 'sandbox allow-scripts',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(preview.html);
    return true;
  }
  // Backward-compatible tokens read (GET /api/tokens)
  if (url.pathname === '/api/tokens' && req.method === 'GET') {
    let data: Record<string, unknown> = {};
    if (fs.existsSync(tokenJsonPath)) {
      try {
        data = parseJsonStrict(fs.readFileSync(tokenJsonPath)) as Record<string, unknown>;
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        data = { error: message.includes('중복된 JSON 키')
          ? `tokens/tokens.json ${message}`
          : 'Failed to parse tokens/tokens.json' };
      }
    }
    sendJson(res, 200, data);
    return true;
  }
  return false;
}
