import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { compileTokensToCss } from './tokenCompiler';
import { analyzeProject, importAnalyzedProject, tokenizeComponentSource } from './projectAnalyzer';
import {
  AI_COMPONENT_SUBMISSION_TEMPLATE,
  buildAiComponentSubmissionPrompt,
  StudioRegistry,
} from '../lib/data/studioData';
import {
  loadProjectRegistry,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import {
  buildComponentPreviewHtml,
  resolveProjectComponentFile,
} from './componentPreviewBundler';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';
import {
  ATOM_MANIFEST_REL_PATH,
  buildAtomManifest,
  checkManifestDrift,
  collectResolvedTokenValues,
  resolveManifestPaths,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import { buildComponentTokenUsage } from '../lib/services/componentTokenUsage';
import {
  EXAMPLE_COMPOSITION_PLAN,
  parseCompositionPlanJson,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import {
  aiInstructionsStatus,
  refreshAiInstructions,
} from '../lib/services/aiInstructions';
import { buildComponentPreviewList } from '../lib/services/studioPreviews';
import { parseTokenSearchQuery, searchStudioTokens } from '../lib/services/studioTokenSearch';
import { COMPONENT_MAP, supportModuleImports } from '../lib/services/componentDeps';
import { previewSelection } from '../lib/services/initComponentSelection';
import { ensureUiBarrelExport } from '../lib/services/componentScaffold';
import { applyGatewayTheme, buildStudioGatewayStatus } from './studioGateway';

function readProjectFile(cwd: string, file: string): string | null {
  try { return fs.readFileSync(path.join(cwd, file), 'utf8'); } catch { return null; }
}
function refreshInstructionsFor(cwd: string) {
  const { registry } = loadProjectRegistry(cwd);
  const { manifest } = buildAtomManifest(cwd, registry);
  return refreshAiInstructions(manifest, (f) => readProjectFile(cwd, f),
    (f, content) => fs.writeFileSync(path.join(cwd, f), content));
}

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10MB guard
const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function isAllowedOrigin(origin: string | undefined, allowFigmaNull = false): boolean {
  if (!origin) return true; // Same-origin non-CORS or local CLI/Node request
  if (LOCAL_ORIGIN_RE.test(origin)) return true;
  if (allowFigmaNull && origin === 'null') return true;
  return false;
}

function applyCorsHeaders(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  allowFigmaNull = false
): boolean {
  const origin = req.headers.origin;
  const secFetchSite = req.headers['sec-fetch-site'];

  if (origin) {
    if (!isAllowedOrigin(origin, allowFigmaNull)) {
      return false;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (secFetchSite === 'cross-site') {
    return false;
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Atom-Client');
  return true;
}

function readRequestBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.on('data', (chunk: Buffer | string) => {
      bytes += typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, statusCode: number, data: unknown) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function getStudioDistDir(): string {
  try {
    if (typeof __dirname !== 'undefined') {
      return path.resolve(__dirname, 'studio');
    }
    const currentFile = fileURLToPath(import.meta.url);
    return path.resolve(path.dirname(currentFile), 'studio');
  } catch {
    return path.resolve(process.cwd(), 'dist', 'studio');
  }
}

function openBrowserUrl(targetUrl: string) {
  try {
    const platform = process.platform;
    let child;
    if (platform === 'win32') {
      child = spawn('cmd', ['/c', 'start', '', targetUrl], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
    } else if (platform === 'darwin') {
      child = spawn('open', [targetUrl], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' });
    }
    child.unref();
  } catch {
    // Non-fatal: user can still open the printed URL manually.
  }
}

export function startLocalTokenStudio(
  options: { port?: number; host?: string; cwd?: string; openBrowser?: boolean; onboarding?: boolean } = {}
) {
  const host = options.host || '127.0.0.1';
  const cwd = options.cwd || process.cwd();

  // The manifest is the contract for where this project's SSOT/CSS live;
  // fall back to conventional paths only when it does not exist yet.
  const manifestPaths = resolveManifestPaths(cwd);
  const port = options.port ?? manifestPaths.studioPort;
  const tokenJsonPath = path.join(cwd, manifestPaths.tokensRelPath);
  const cssPath = path.join(cwd, manifestPaths.cssRelPath);
  const registryPath = tokenJsonPath;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    // Origin "null" (Figma plugin, but also any sandboxed iframe on any
    // site) is only trusted for reads and plan validation. Every endpoint
    // that writes project files requires a localhost origin (or none).
    const isFigmaNullAllowed =
      req.method === 'GET' || url.pathname === '/api/studio/plan/validate';
    const allowFigmaNull = isFigmaNullAllowed;

    // DNS-rebinding guard: a public hostname resolving to 127.0.0.1 must
    // not reach the studio. Only loopback Host headers (or the explicitly
    // configured bind host) are accepted.
    const hostHeader = (req.headers.host || '').toLowerCase();
    const hostName = hostHeader.startsWith('[')
      ? hostHeader.slice(0, hostHeader.indexOf(']') + 1)
      : hostHeader.split(':')[0];
    const allowedHosts = new Set(['localhost', '127.0.0.1', '[::1]', host.toLowerCase()]);
    if (hostHeader && !allowedHosts.has(hostName)) {
      sendJson(res, 403, {
        success: false,
        error: 'Forbidden: Local Studio only accepts loopback Host headers.',
      });
      return;
    }

    if (!applyCorsHeaders(req, res, allowFigmaNull)) {
      sendJson(res, 403, {
        success: false,
        error: 'Forbidden: Cross-origin access to Local Studio is restricted to localhost.',
      });
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 0. Manifest contract + drift status (studio <-> project <-> templates)
    if (url.pathname === '/api/studio/manifest' && req.method === 'GET') {
      try {
        const { registry } = loadProjectRegistry(cwd);
        const drift = checkManifestDrift(cwd, registry);
        const { manifest } = buildAtomManifest(cwd, registry);
        sendJson(res, 200, { success: true, manifest, drift });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        sendJson(res, 500, { success: false, error: msg });
      }
      return;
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
      return;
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
      return;
    }

    if (url.pathname === '/api/studio/plan/validate' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as { request?: unknown; requestText?: unknown };
        let request: unknown = body.request;
        if (typeof body.requestText === 'string') {
          const parsed = parseCompositionPlanJson(body.requestText);
          if (parsed.error) {
            sendJson(res, 400, { success: false, error: parsed.error.message, issue: parsed.error });
            return;
          }
          request = parsed.request;
        }
        if (request === undefined) {
          sendJson(res, 400, { success: false, error: 'Missing request or requestText.' });
          return;
        }
        const { registry } = loadProjectRegistry(cwd);
        const { manifest } = buildAtomManifest(cwd, registry);
        const result = validateCompositionRequest(request, manifest);
        sendJson(res, 200, { success: true, plan: result.plan, report: result.report });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid JSON payload';
        sendJson(res, 400, { success: false, error: msg });
      }
      return;
    }

    // 0.6 Token search/filter over the SSOT (q, tier, type, family, used, limit, offset)
    if (url.pathname === '/api/studio/tokens' && req.method === 'GET') {
      try {
        const ssot = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
        const { registry } = loadProjectRegistry(cwd);
        const { manifest } = buildAtomManifest(cwd, registry);
        const result = searchStudioTokens(ssot, manifest, parseTokenSearchQuery(url.searchParams));
        sendJson(res, 200, { success: true, ...result, manifestContentHash: manifest.contentHash });
      } catch (err: unknown) {
        sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
      }
      return;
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
            return;
          }
          sendJson(res, 200, {
            success: true,
            components: [component],
            manifestContentHash: manifest.contentHash,
          });
          return;
        }
        sendJson(res, 200, {
          success: true,
          components: all,
          manifestContentHash: manifest.contentHash,
        });
      } catch (err: unknown) {
        sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
      }
      return;
    }

    // 0.8 Gateway Hub: SSOT files + Figma registry + MCP config + themes
    // in one read; theme apply is a local-only write (localhost origin
    // required by the CORS guard above, like every file-writing endpoint).
    if (url.pathname === '/api/studio/gateway' && req.method === 'GET') {
      try {
        sendJson(res, 200, { success: true, gateway: buildStudioGatewayStatus(cwd) });
      } catch (err: unknown) {
        sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
      }
      return;
    }

    if (url.pathname === '/api/studio/gateway/theme' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as { themeId?: unknown };
        if (typeof body.themeId !== 'string' || !body.themeId) {
          sendJson(res, 400, { success: false, error: 'Missing themeId.' });
          return;
        }
        const result = applyGatewayTheme(cwd, body.themeId);
        sendJson(res, 200, { success: true, ...result });
      } catch (err: unknown) {
        sendJson(res, 400, { success: false, error: err instanceof Error ? err.message : 'Theme apply failed' });
      }
      return;
    }

    // 1. SSOT Studio Registry API
    if (url.pathname === '/api/studio/registry' && req.method === 'GET') {
      try {
        const result = loadProjectRegistry(cwd);
        sendJson(res, 200, {
          ...result,
          syncedAt: new Date().toISOString(),
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        sendJson(res, 500, { error: msg });
      }
      return;
    }

    // 2. Save Full Studio Registry (tokens/tokens.json + tokens/tokens.json + css/atom-ui.css)
    if (url.pathname === '/api/studio/save' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as {
          registry?: StudioRegistry;
          tokensJson?: unknown;
          cssString?: string;
        };

        if (body.registry && typeof body.registry === 'object') {
          const formattedTokens =
            typeof body.tokensJson === 'string'
              ? body.tokensJson
              : body.tokensJson
              ? JSON.stringify(body.tokensJson, null, 2)
              : undefined;
          const result = saveProjectRegistry(cwd, body.registry, {
            tokensJson: formattedTokens,
            cssString: typeof body.cssString === 'string' ? body.cssString : undefined,
          });
          sendJson(res, 200, {
            success: true,
            filesWritten: result.filesWritten,
            registry: result.registry,
            templateErrors: result.templateErrors,
            instructions: refreshInstructionsFor(cwd),
          });
          return;
        }

        sendJson(res, 400, { success: false, error: 'Missing registry payload.' });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid JSON payload';
        sendJson(res, 400, { success: false, error: msg });
      }
      return;
    }

    // 3. Submit Standardized AI Component Spec -> Scaffolds components/ui/<Name>.tsx + updates SSOT
    if (url.pathname === '/api/studio/components' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const parsed = JSON.parse(raw || '{}');
        const spec = parsed?.spec && typeof parsed.spec === 'object' ? parsed.spec : parsed;
        const result = submitComponentSpec(cwd, spec);
        sendJson(res, result.success ? 200 : 400, result);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid component JSON';
        sendJson(res, 400, { success: false, errors: [msg] });
      }
      return;
    }


    // 3.5 Install components chosen in the onboarding side-menu selection.
    if (url.pathname === '/api/studio/install-components' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as { ids?: unknown };
        const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string') : [];
        const preview = previewSelection(ids);
        const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
        const uiDir = path.join(cwd, 'components', 'ui');
        fs.mkdirSync(uiDir, { recursive: true });
        const installed: string[] = [];
        for (const id of preview.installOrder) {
          const fileName = COMPONENT_MAP[id];
          const src = path.join(pkgRoot, 'components', 'ui', fileName);
          if (!fs.existsSync(src)) continue;
          let code = fs.readFileSync(src, 'utf-8');
          if (path.resolve(cwd) !== path.resolve(pkgRoot)) {
            code = code.replace(/from\s+['"]\.\.\/\.\.\/lib\/[^'"]+['"]/g, "from 'atomsystem'");
          }
          fs.writeFileSync(path.join(uiDir, fileName), code, 'utf-8');
          for (const supportFile of supportModuleImports(code)) {
            const supportSrc = path.join(pkgRoot, 'components', 'ui', supportFile);
            if (fs.existsSync(supportSrc)) fs.copyFileSync(supportSrc, path.join(uiDir, supportFile));
          }
          ensureUiBarrelExport(uiDir, fileName.replace(/\.tsx$/i, ''));
          installed.push(id);
        }
        const loaded = loadProjectRegistry(cwd);
        saveProjectRegistry(cwd, loaded.registry);
        writeAtomManifest(cwd, loaded.registry);
        refreshInstructionsFor(cwd);
        sendJson(res, 200, { success: true, installed, addedDeps: preview.addedDeps });
      } catch (err: unknown) {
        sendJson(res, 400, { success: false, error: err instanceof Error ? err.message : 'Install failed' });
      }
      return;
    }

    // 4. Auto-discover components/ui/* and recompile artifacts
    if (url.pathname === '/api/studio/sync' && req.method === 'POST') {
      try {
        const loaded = loadProjectRegistry(cwd);
        const saved = saveProjectRegistry(cwd, loaded.registry);
        sendJson(res, 200, {
          success: true,
          componentCount: saved.registry.components.length,
          discoveredFiles: loaded.discoveredFiles,
          filesWritten: saved.filesWritten,
          registry: saved.registry,
          templateErrors: saved.templateErrors,
          instructions: refreshInstructionsFor(cwd),
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sync failed';
        sendJson(res, 500, { success: false, error: msg });
      }
      return;
    }

    // 4.5. Analyze existing project code & import selected tokens/components into SSOT
    if (url.pathname === '/api/studio/analyze' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = raw.trim()
          ? (JSON.parse(raw) as {
              targetPath?: string;
              files?: Array<{ name: string; content: string }>;
            })
          : {};
        const report = analyzeProject(cwd, {
          targetPath: typeof body.targetPath === 'string' ? body.targetPath : undefined,
          files: Array.isArray(body.files) ? body.files : undefined,
        });
        sendJson(res, 200, { success: true, report });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Analyze failed';
        sendJson(res, 400, { success: false, error: msg });
      }
      return;
    }

    if (url.pathname === '/api/studio/tokenize' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as {
          content?: string;
          customReplacements?: Record<string, string>;
        };
        if (typeof body.content !== 'string') {
          sendJson(res, 400, { success: false, error: 'Missing content string.' });
          return;
        }
        const result = tokenizeComponentSource(body.content, body.customReplacements);
        sendJson(res, 200, { success: true, ...result });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Tokenize failed';
        sendJson(res, 400, { success: false, error: msg });
      }
      return;
    }

    if (url.pathname === '/api/studio/import' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as {
          themeName?: string;
          brandColor?: string;
          specs?: unknown[];
          targetPath?: string;
          registerToStudio?: boolean;
          applyToSourceFiles?: boolean;
          targetFiles?: string[];
          customReplacements?: Record<string, string>;
          sourceSnippets?: Array<{ name: string; content: string }>;
        };
        const result = importAnalyzedProject(cwd, {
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
      return;
    }

    if (url.pathname === '/api/studio/component-previews' && req.method === 'GET') {
      try {
        const { registry } = loadProjectRegistry(cwd);
        const { manifest } = buildAtomManifest(cwd, registry);
        sendJson(res, 200, {
          success: true,
          ...buildComponentPreviewList(manifest, (id) => resolveProjectComponentFile(cwd, id)),
        });
      } catch (err: unknown) {
        sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : 'Unknown error' });
      }
      return;
    }

    if (url.pathname === '/api/studio/component-preview-meta' && req.method === 'GET') {
      const compId = url.searchParams.get('component') || '';
      const resolved = resolveProjectComponentFile(cwd, compId);
      sendJson(res, 200, {
        available: Boolean(resolved),
        relPath: resolved?.relPath || null,
      });
      return;
    }

    if (url.pathname === '/api/studio/preview-frame' && req.method === 'GET') {
      const compId = url.searchParams.get('component') || '';
      const preview = buildComponentPreviewHtml(cwd, compId);
      if (!preview) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Component source file not found in project');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(preview.html);
      return;
    }

    // 5. Backward-Compatible Tokens API (GET / POST)
    if (url.pathname === '/api/tokens' && req.method === 'GET') {
      let data: Record<string, unknown> = {};
      if (fs.existsSync(tokenJsonPath)) {
        try {
          data = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
        } catch {
          data = { error: 'Failed to parse tokens/tokens.json' };
        }
      }
      sendJson(res, 200, data);
      return;
    }

    if (url.pathname === '/api/tokens' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const newTokens = JSON.parse(raw);

        const tokensDir = path.dirname(tokenJsonPath);
        if (!fs.existsSync(tokensDir)) fs.mkdirSync(tokensDir, { recursive: true });
        fs.writeFileSync(tokenJsonPath, JSON.stringify(newTokens, null, 2), 'utf-8');

        const compiledCss = compileTokensToCss(newTokens);
        writeBundledCssAssets(cwd, compiledCss);
        const { registry } = loadProjectRegistry(cwd);
        const manifestResult = writeAtomManifest(cwd, registry);

        sendJson(res, 200, {
          success: true,
          message: 'Tokens and CSS compiled successfully (universal classes preserved)!',
          filesWritten: [manifestPaths.tokensRelPath, 'css/tokens.css', manifestPaths.cssRelPath, manifestResult.relPath],
          templateErrors: manifestResult.templateErrors,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid token JSON';
        sendJson(res, 400, { success: false, error: msg });
      }
      return;
    }

    // 6. Serve Standalone Studio SPA (dist/studio) or fallback HTML
    const studioDistDir = getStudioDistDir();
    if (url.pathname === '/studio.js' || url.pathname === '/studio.css') {
      const assetPath = path.join(studioDistDir, url.pathname.slice(1));
      if (fs.existsSync(assetPath)) {
        const contentType = url.pathname.endsWith('.js')
          ? 'application/javascript; charset=utf-8'
          : 'text/css; charset=utf-8';
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
        res.end(fs.readFileSync(assetPath));
        return;
      }
    }

    if (
      req.method === 'GET' &&
      (url.pathname === '/' ||
        url.pathname === '/index.html' ||
        url.pathname === '/studio' ||
        url.pathname.startsWith('/studio/'))
    ) {
      const indexPath = path.join(studioDistDir, 'index.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      if (fs.existsSync(indexPath)) {
        res.end(fs.readFileSync(indexPath, 'utf-8'));
      } else {
        res.end(getStudioHtml());
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });

  server.listen(port, host, () => {
    const baseUrl = `http://localhost:${port}`;
    const launchUrl = options.onboarding ? `${baseUrl}/?onboarding=1` : baseUrl;

    console.log(`\n🎨 AtomSystem Local SSOT Studio running at:`);
    console.log(`   👉 ${launchUrl} (bound to ${host})\n`);
    console.log(`   Registry SSOT : ${path.relative(cwd, registryPath)}`);
    console.log(`   Manifest      : ${ATOM_MANIFEST_REL_PATH} (GET /api/studio/manifest)`);
    console.log(`   Tokens file   : ${path.relative(cwd, tokenJsonPath)}`);
    console.log(`   Compiled CSS  : ${path.relative(cwd, cssPath)}`);
    if (options.onboarding) {
      console.log(`\n🧭 Guided Onboarding Wizard active — complete 4 steps in your browser.`);
    }
    console.log(`\nPress Ctrl+C to stop the studio server.\n`);

    if (options.openBrowser) {
      openBrowserUrl(launchUrl);
    }
  });

  return server;
}

function getStudioHtml(): string {
  const sampleSpecJson = JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2)
    .replace(/<\/script/gi, '<\\/script');
  const aiPromptText = JSON.stringify(buildAiComponentSubmissionPrompt('새 UI 컴포넌트'));

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AtomSystem Local SSOT Studio</title>
  <link rel="stylesheet" href="https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css">
  <style>
    :root {
      --bg: #ffffff;
      --card-bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --accent: #3182f6;
      --success: #10b981;
      --danger: #ef4444;
      --radius: 10px;
      --font-sans: 'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0a0a0a;
        --card-bg: #141414;
        --surface: #1b1b1e;
        --border: #27272a;
        --text: #ededed;
        --muted: #a1a1aa;
      }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.5;
    }
    .shell { max-width: 1280px; margin: 0 auto; padding: 24px 20px; }
    header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px;
      padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 20px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .badge {
      font-size: 11px; font-family: monospace; padding: 3px 8px;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
      border-radius: 6px; color: var(--accent); font-weight: 700;
    }
    h1 { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    p.desc { font-size: 12px; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn {
      padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600;
      cursor: pointer; border: 1px solid var(--border); background: var(--surface); color: var(--text);
      font-family: inherit; transition: opacity 0.15s, border-color 0.15s;
    }
    .btn:hover { border-color: var(--accent); }
    .btn-primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
    .tabs {
      display: inline-flex; gap: 6px; padding: 4px; border-radius: 10px;
      background: var(--card-bg); border: 1px solid var(--border); margin-bottom: 20px;
    }
    .tab-btn {
      padding: 7px 14px; border-radius: 7px; border: none; background: transparent;
      color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit;
    }
    .tab-btn.active { background: var(--accent); color: #ffffff; }
    .studio-grid { display: grid; grid-template-columns: 280px 1fr; gap: 20px; align-items: start; }
    @media (max-width: 860px) { .studio-grid { grid-template-columns: 1fr; } }
    .panel {
      background: var(--card-bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px;
    }
    .comp-list { display: flex; flex-direction: column; gap: 4px; max-height: 580px; overflow-y: auto; }
    .comp-item {
      width: 100%; text-align: left; padding: 9px 12px; border-radius: 7px;
      border: 1px solid transparent; background: transparent; color: var(--text);
      font-size: 12px; font-weight: 500; cursor: pointer; display: flex; justify-content: space-between;
      font-family: inherit;
    }
    .comp-item:hover { background: var(--surface); border-color: var(--border); }
    .comp-item.active { background: var(--accent); color: #ffffff; font-weight: 700; }
    .meta-mono { font-family: monospace; font-size: 11px; color: var(--muted); }
    .comp-item.active .meta-mono { color: rgba(255,255,255,0.85); }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; margin-top: 12px; }
    .spec-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 12px;
    }
    .spec-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
    .spec-sub { font-size: 11px; color: var(--muted); }
    .field { margin-bottom: 14px; }
    label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px; }
    input[type="text"], textarea, select {
      width: 100%; background: var(--surface); border: 1px solid var(--border); color: var(--text);
      padding: 9px 12px; font-size: 12px; border-radius: 8px; font-family: inherit;
    }
    textarea { font-family: monospace; min-height: 300px; line-height: 1.5; }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: var(--success); color: #ffffff;
      padding: 10px 16px; border-radius: 8px; font-size: 12px; font-weight: 700; display: none;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2); z-index: 99;
    }
    .hidden { display: none; }
    .token-usage-wrap { overflow-x: auto; margin-top: 12px; }
    .token-usage-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .token-usage-table th, .token-usage-table td {
      text-align: left; vertical-align: top; padding: 7px 9px;
      border-bottom: 1px solid var(--border); background: var(--surface);
    }
    .token-usage-table th { color: var(--muted); font-weight: 700; white-space: nowrap; }
    .token-usage-table td { font-family: monospace; word-break: break-all; }
    .token-swatch {
      display: inline-block; width: 11px; height: 11px; border-radius: 3px;
      border: 1px solid var(--border); margin-right: 6px; vertical-align: -1px;
    }
  </style>
</head>
<body>
  <div class="shell">
    <header>
      <div>
        <div class="brand">
          <span class="badge">SSOT · Spoqa Han Sans Neo</span>
          <h1>AtomSystem Local Component &amp; Token Studio</h1>
        </div>
        <p class="desc">프로젝트 전체 컴포넌트 레지스트리(tokens/tokens.json), AI 컴포넌트 제출·자동 생성, CSS 컴파일을 통합 관리합니다.</p>
      </div>
      <div class="actions">
        <button class="btn" onclick="syncRegistry()">🔄 components/ui 자동 스캔 동기화</button>
        <button class="btn btn-primary" onclick="saveRegistry()">💾 프로젝트에 즉시 반영 (SSOT 저장)</button>
      </div>
    </header>

    <div class="tabs">
      <button class="tab-btn active" id="tab-btn-components" onclick="switchTab('components')">🧩 컴포넌트 레지스트리 (<span id="comp-count">0</span>)</button>
      <button class="tab-btn" id="tab-btn-submit" onclick="switchTab('submit')">🤖 AI 컴포넌트 양식 제출</button>
      <button class="tab-btn" id="tab-btn-tokens" onclick="switchTab('tokens')">🎛️ 빠른 토큰 &amp; CSS</button>
      <button class="tab-btn" id="tab-btn-templates" onclick="switchTab('templates')">🧱 템플릿 &amp; Composition Plan</button>
    </div>

    <!-- TAB 1: Component Registry Inspector -->
    <section id="tab-components" class="studio-grid">
      <div class="panel">
        <div class="field" style="margin-bottom: 10px;">
          <input type="text" id="comp-search" placeholder="컴포넌트 검색..." oninput="renderComponentList()" />
        </div>
        <div class="comp-list" id="comp-list"></div>
      </div>

      <div class="panel" id="comp-detail">
        <p class="desc">좌측 목록에서 컴포넌트를 선택하세요.</p>
      </div>
    </section>

    <!-- TAB 2: AI Component Submission -->
    <section id="tab-submit" class="panel hidden">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h2 style="font-size:15px; font-weight:800;">AI 컴포넌트 명세 제출 (Type · Variable · Status 자동 스캐폴딩)</h2>
          <p class="desc">제출하면 components/ui/&lt;Name&gt;.tsx, index.ts, tokens.json, css/atom-ui.css가 즉시 생성·반영됩니다.</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn" onclick="copyAiPrompt()">📋 AI 프롬프트 복사</button>
          <button class="btn" onclick="resetSampleJson()">✨ 샘플 JSON 채우기</button>
        </div>
      </div>

      <div class="field">
        <textarea id="ai-spec-json"></textarea>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <span class="meta-mono" id="submit-status"></span>
        <button class="btn btn-primary" onclick="submitAiComponent()">🚀 등록 &amp; 프로젝트 전체 반영</button>
      </div>
    </section>

    <!-- TAB 3: Quick Global Tokens -->
    <section id="tab-tokens" class="panel hidden">
      <h2 style="font-size:15px; font-weight:800; margin-bottom:12px;">글로벌 시맨틱 토큰 빠른 편집 (tokens/tokens.json)</h2>
      <div class="studio-grid" style="grid-template-columns: 1fr 1fr;">
        <div>
          <div class="field">
            <label>Primary Brand Color (--atom-color-primary)</label>
            <input type="text" id="quick-primary" value="#3182f6" />
          </div>
          <div class="field">
            <label>기본 Radius (--atom-radius-md)</label>
            <input type="text" id="quick-radius" value="8px" />
          </div>
          <button class="btn btn-primary" onclick="saveQuickTokens()">토큰 저장 및 CSS 재컴파일</button>
          <div class="field" style="margin-top:18px;">
            <label>토큰 검색 (id·경로·값·설명, tier/type/family/used 필터는 API 쿼리)</label>
            <input type="text" id="token-search-q" placeholder="예: primary, space, blue" />
          </div>
          <button class="btn" onclick="searchTokens()">🔍 토큰 검색</button>
          <span class="meta-mono" id="token-search-status"></span>
          <div id="token-search-results" class="cards" style="margin-top:10px;"></div>
        </div>
        <div>
          <div class="spec-card">
            <div class="spec-title">SSOT 파일 경로</div>
            <div class="meta-mono" style="margin-top:6px;">
              • tokens/tokens.json<br>
              • tokens/tokens.json<br>
              • css/atom-ui.css<br>
              • components/ui/*.tsx
            </div>
          </div>
        </div>
      </div>
    </section>
    <!-- TAB 4: Templates & Composition Plan -->
    <section id="tab-templates" class="panel hidden">
      <h2 style="font-size:15px; font-weight:800; margin-bottom:6px;">템플릿 (manifest 등록)</h2>
      <p class="desc">atom.manifest.json에 등록된 templates/*.template.json 목록이에요.</p>
      <div id="template-list" class="cards"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">컴포넌트 미리보기 (manifest 등록)</h2>
      <p class="desc" id="preview-counts">등록 컴포넌트와 로컬 미리보기 가능 여부예요.</p>
      <div id="preview-list" class="cards"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">AI 지시문 상태</h2>
      <p class="desc">토큰을 저장하면 manifest 기준으로 자동 재생성돼요.</p>
      <div id="instructions-status" class="meta-mono"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">Composition Plan 검증</h2>
      <p class="desc">AI가 만든 plan JSON을 붙여넣으면 manifest 기준으로 검증해요. 등록 안 된 컴포넌트·raw 값은 거부돼요.</p>
      <div class="field"><textarea id="plan-json"></textarea></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <span class="meta-mono" id="plan-status"></span>
        <span style="display:flex; gap:8px;">
          <button class="btn" onclick="loadExamplePlan()">✨ 예제 plan 채우기</button>
          <button class="btn btn-primary" onclick="validatePlan()">검증하기</button>
        </span>
      </div>
      <pre id="plan-report" class="meta-mono" style="white-space:pre-wrap; margin-top:12px;"></pre>
    </section>
  </div>

  <div id="toast" class="toast">✓ 완료되었습니다!</div>

  <script>
    const SAMPLE_SPEC = ${sampleSpecJson};
    const AI_PROMPT = ${aiPromptText};
    let registryState = null;
    let selectedCompId = 'button';
    let tokenUsageState = null;
    let tokenUsageLoading = false;

    async function loadTokenUsage() {
      if (tokenUsageState || tokenUsageLoading) return;
      tokenUsageLoading = true;
      try {
        const res = await fetch('/api/studio/component-tokens');
        const data = await res.json();
        if (data.success) {
          tokenUsageState = {};
          (data.components || []).forEach((c) => { tokenUsageState[c.id] = c; });
          renderComponentDetail();
        }
      } catch (e) { /* detail keeps the loading note; bindings above still show */ }
      tokenUsageLoading = false;
    }

    function tokenUsageHtml(compId) {
      const usage = tokenUsageState && tokenUsageState[compId];
      if (!usage) return '<p class="desc" style="margin-top:8px;">manifest 바인딩 불러오는 중…</p>';
      if (!usage.tokens.length) return '<p class="desc" style="margin-top:8px;">등록된 토큰 바인딩이 없어요.</p>';
      const rows = usage.tokens.map((t) => {
        const isColor = t.value && (/^#[0-9a-f]{3,8}$/i.test(t.value) || /^(rgb|hsl|oklch)\\([0-9a-z.,%\\s/-]+\\)$/i.test(t.value));
        const swatch = isColor ? '<span class="token-swatch" style="background:' + esc(t.value) + '"></span>' : '';
        const where = t.usages.length
          ? t.usages.map((u) => esc(u.variant) + ' · ' + esc(u.property)).join('<br>')
          : '— (tokenRefs만 있음)';
        return '<tr><td>' + esc(t.token) + '</td><td>' + swatch + esc(t.value == null ? '—' : t.value) + '</td><td>' + where + '</td></tr>';
      }).join('');
      return '<p class="desc" style="margin-top:6px;">토큰 ' + usage.tokenCount + '개 · 바인딩 ' + usage.bindingCount + '곳 (manifest tokenBindings 기준)</p>' +
        '<div class="token-usage-wrap"><table class="token-usage-table"><thead><tr><th>토큰</th><th>값</th><th>사용 위치 (variant · property)</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>';
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      setTimeout(() => { el.style.display = 'none'; }, 3000);
    }

    function switchTab(name) {
      ['components', 'submit', 'tokens', 'templates'].forEach((t) => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== name);
        document.getElementById('tab-btn-' + t).classList.toggle('active', t === name);
      });
      if (name === 'templates') loadTemplates();
    }

    let examplePlanState = null;
    let templatePlansState = {};
    async function loadTemplates() {
      const res = await fetch('/api/studio/templates');
      const data = await res.json();
      examplePlanState = data.examplePlan;
      templatePlansState = {};
      (data.templates || []).forEach((t) => { templatePlansState[t.id] = t.plan; });
      const el = document.getElementById('template-list');
      el.innerHTML = (data.templates || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.name) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(t.path) + '<br>컴포넌트: ' +
        esc((t.componentRefs || []).join(', ')) + '<br>토큰: ' + esc((t.tokenRefs || []).join(', ')) +
        '</div><div style="margin-top:10px; display:flex; gap:8px;">' +
        '<button class="btn" onclick="loadTemplatePlan(\\'' + esc(t.id) + '\\')">📋 plan으로 불러오기</button>' +
        '<button class="btn btn-primary" onclick="loadTemplatePlan(\\'' + esc(t.id) + '\\', true)">불러와서 검증</button>' +
        '</div></div>').join('') || '<p class="desc">등록된 템플릿이 없어요.</p>';
      const prev = await (await fetch('/api/studio/component-previews')).json();
      document.getElementById('preview-counts').textContent =
        '등록 ' + prev.counts.total + '개 · 설치됨 ' + prev.counts.installed + '개 · 미리보기 가능 ' + prev.counts.previewAvailable + '개';
      document.getElementById('preview-list').innerHTML = (prev.previews || []).map((p) =>
        '<div class="spec-card"><div class="spec-title">' + esc(p.name) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(p.id) + ' · ' + esc(p.figmaComponentSetName) +
        '<br>' + (p.previewAvailable ? '🖼 ' + esc(p.previewRelPath) : '⬜ 미리보기 없음 (add ' + esc(p.id) + ')') +
        (p.variants.length ? '<br>variant: ' + esc(p.variants.join(', ')) : '') +
        '</div></div>').join('');
      const ins = await (await fetch('/api/studio/instructions')).json();
      document.getElementById('instructions-status').textContent =
        (ins.instructions || []).map((i) => (i.inSync ? '✅ ' : i.present ? '🔄 ' : '⬜ ') + i.file).join('  ·  ');
      if (data.templateErrors && data.templateErrors.length) {
        document.getElementById('plan-status').textContent = '템플릿 오류: ' + data.templateErrors.join(' / ');
      }
    }

    function loadExamplePlan() {
      if (examplePlanState) document.getElementById('plan-json').value = JSON.stringify(examplePlanState, null, 2);
    }

    function loadTemplatePlan(id, validate) {
      const plan = templatePlansState[id];
      if (!plan) { document.getElementById('plan-status').textContent = '❌ 템플릿을 찾을 수 없어요: ' + id; return; }
      const box = document.getElementById('plan-json');
      box.value = JSON.stringify(plan, null, 2);
      document.getElementById('plan-report').textContent = '';
      document.getElementById('plan-status').textContent = '📋 ' + id + ' 템플릿을 plan으로 불러왔어요. 수정 후 검증하세요.';
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.focus();
      if (validate) validatePlan();
    }

    async function validatePlan() {
      const text = document.getElementById('plan-json').value;
      const res = await fetch('/api/studio/plan/validate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: text }),
      });
      const data = await res.json();
      const reportEl = document.getElementById('plan-report');
      if (!data.success) {
        document.getElementById('plan-status').textContent = '❌ ' + data.error;
        reportEl.textContent = '';
        return;
      }
      const r = data.report;
      document.getElementById('plan-status').textContent = r.ok
        ? '✅ 검증 통과 · 노드 ' + r.nodeCount + '개'
        : '❌ 검증 실패 · 오류 ' + r.errors.length + '건';
      reportEl.textContent = JSON.stringify(r, null, 2);
    }

    async function searchTokens() {
      const q = document.getElementById('token-search-q').value.trim();
      const res = await fetch('/api/studio/tokens?limit=30' + (q ? '&q=' + encodeURIComponent(q) : ''));
      const data = await res.json();
      document.getElementById('token-search-status').textContent = data.success
        ? '총 ' + data.total + '개 중 ' + data.tokens.length + '개 표시'
        : '❌ ' + data.error;
      document.getElementById('token-search-results').innerHTML = (data.tokens || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.id || t.path) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(t.path) + ' · ' + esc(t.tier) +
        (t.type ? ' · ' + esc(t.type) : '') + '<br>' + esc(t.value) +
        (t.used ? '<br>사용 중: ' + esc(t.usedByComponents.join(', ')) : '<br>미사용') +
        '</div></div>').join('');
    }

    async function loadRegistry() {
      const res = await fetch('/api/studio/registry');
      const data = await res.json();
      registryState = data.registry;
      document.getElementById('comp-count').textContent = registryState.components.length;
      if (!registryState.components.some((c) => c.id === selectedCompId) && registryState.components[0]) {
        selectedCompId = registryState.components[0].id;
      }
      renderComponentList();
      renderComponentDetail();
    }

    function esc(v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function renderComponentList() {
      if (!registryState) return;
      const q = (document.getElementById('comp-search').value || '').toLowerCase();
      const listEl = document.getElementById('comp-list');
      listEl.innerHTML = '';
      const items = registryState.components.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
      items.forEach((c) => {
        const btn = document.createElement('button');
        btn.className = 'comp-item ' + (c.id === selectedCompId ? 'active' : '');
        btn.onclick = () => selectComponent(c.id);
        const nameSpan = document.createElement('span');
        nameSpan.textContent = c.name;
        const metaSpan = document.createElement('span');
        metaSpan.className = 'meta-mono';
        metaSpan.textContent = (c.types ? c.types.length + 'T / ' : '') + c.variables.length + 'V';
        btn.appendChild(nameSpan);
        btn.appendChild(metaSpan);
        listEl.appendChild(btn);
      });
    }

    function selectComponent(id) {
      selectedCompId = id;
      renderComponentList();
      renderComponentDetail();
    }

    function renderComponentDetail() {
      if (!registryState) return;
      const comp = registryState.components.find((c) => c.id === selectedCompId);
      const container = document.getElementById('comp-detail');
      if (!comp) return;
      const typesHtml = (comp.types || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.name) + '</div><div class="meta-mono">type="' + esc(t.id) + '"</div><p class="spec-sub" style="margin-top:6px;">' + esc(t.whenToUse || t.description || '') + '</p></div>'
      ).join('') || '<div class="meta-mono">기본 Standard Type 사용</div>';

      const varsHtml = (comp.variables || []).map((v) =>
        '<div class="spec-card"><div class="spec-title">' + esc(v.name) + '</div><div class="meta-mono">variable="' + esc(v.id) + '"</div><div class="meta-mono" style="margin-top:6px;">' +
          Object.entries(v.tokenBindings || {}).map(([k, val]) => esc(k) + ': ' + esc(val)).join('<br>') +
        '</div></div>'
      ).join('');

      container.innerHTML =
        '<div style="display:flex; justify-content:space-between; align-items:start; gap:12px; border-bottom:1px solid var(--border); padding-bottom:12px;">' +
          '<div><h2 style="font-size:18px; font-weight:800;">' + esc(comp.name) + '</h2><p class="desc">' + esc(comp.description) + '</p>' +
          (comp.sourceFile ? '<div class="meta-mono" style="margin-top:4px;">📄 ' + esc(comp.sourceFile) + '</div>' : '') + '</div>' +
          '<span class="badge">' + esc(comp.category) + '</span>' +
        '</div>' +
        '<h3 style="font-size:13px; margin-top:16px;">1. Types (' + ((comp.types || []).length) + ')</h3>' +
        '<div class="cards">' + typesHtml + '</div>' +
        '<h3 style="font-size:13px; margin-top:18px;">2. Variables &amp; Token Bindings (' + ((comp.variables || []).length) + ')</h3>' +
        '<div class="cards">' + varsHtml + '</div>' +
        '<h3 style="font-size:13px; margin-top:18px;">3. 토큰 사용 (이름 · 값 · 사용 위치)</h3>' +
        tokenUsageHtml(comp.id);
      loadTokenUsage();
    }

    async function syncRegistry() {
      const res = await fetch('/api/studio/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        registryState = data.registry;
        tokenUsageState = null;
        document.getElementById('comp-count').textContent = registryState.components.length;
        renderComponentList();
        renderComponentDetail();
        showToast('✓ ' + data.componentCount + '개 컴포넌트 스캔 및 CSS 재컴파일 완료');
      }
    }

    async function saveRegistry() {
      if (!registryState) return;
      const res = await fetch('/api/studio/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registry: registryState }),
      });
      const data = await res.json();
      if (data.success) { tokenUsageState = null; renderComponentDetail(); showToast('✓ SSOT 레지스트리 및 CSS 저장 완료'); }
    }

    function copyAiPrompt() {
      navigator.clipboard.writeText(AI_PROMPT);
      showToast('✓ AI 컴포넌트 요청 프롬프트 복사됨');
    }

    function resetSampleJson() {
      document.getElementById('ai-spec-json').value = JSON.stringify(SAMPLE_SPEC, null, 2);
    }

    async function submitAiComponent() {
      const statusEl = document.getElementById('submit-status');
      try {
        const spec = JSON.parse(document.getElementById('ai-spec-json').value);
        const res = await fetch('/api/studio/components', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ spec }),
        });
        const data = await res.json();
        if (!data.success) {
          statusEl.textContent = '❌ ' + (data.errors || []).join(' | ');
          statusEl.style.color = 'var(--danger)';
          return;
        }
        registryState = data.registry;
        tokenUsageState = null;
        selectedCompId = data.component.id;
        document.getElementById('comp-count').textContent = registryState.components.length;
        renderComponentList();
        renderComponentDetail();
        switchTab('components');
        showToast('✓ ' + data.component.id + ' 스캐폴딩 & 전체 반영 완료!');
      } catch (e) {
        statusEl.textContent = '❌ JSON 오류: ' + e.message;
        statusEl.style.color = 'var(--danger)';
      }
    }

    async function saveQuickTokens() {
      const resGet = await fetch('/api/tokens');
      const cur = await resGet.json();
      if (!cur.color) cur.color = {};
      if (!cur.color.brand) cur.color.brand = {};
      cur.color.brand['color-primary'] = { $value: document.getElementById('quick-primary').value, variable: '--atom-color-primary' };
      const res = await fetch('/api/tokens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cur) });
      const d = await res.json();
      if (d.success) { tokenUsageState = null; renderComponentDetail(); showToast('✓ tokens.json & atom-ui.css 재컴파일 완료'); }
    }

    resetSampleJson();
    loadRegistry();
  </script>
</body>
</html>`;
}
