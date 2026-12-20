import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { compileTokensToCss } from './tokenCompiler';
import { isUnifiedTokensDocument } from '../lib/tokens';
import { analyzeProject, importAnalyzedProject, tokenizeComponentSource } from './projectAnalyzer';
import { StudioRegistry } from '../lib/data/studioData';
import {
  loadProjectRegistry,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';
import {
  ATOM_MANIFEST_REL_PATH,
  buildAtomManifest,
  resolveManifestPaths,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import {
  parseCompositionPlanJson,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import { refreshAiInstructions } from '../lib/services/aiInstructions';
import { COMPONENT_MAP, supportModuleImports } from '../lib/services/componentDeps';
import { previewSelection } from '../lib/services/initComponentSelection';
import { ensureUiBarrelExport } from '../lib/services/componentScaffold';
import { applyGatewayTheme } from './studioGateway';
import {
  appendJudgment,
  JUDGMENT_LOG_RELATIVE_PATH,
  readJudgmentLog,
  summarizeJudgments,
} from '../lib/services/judgmentFeedback';
import { applyCorsHeaders, readRequestBody, sendJson } from './studio/security';
import { getStudioHtml } from './studio/studioHtml';
import { handleStudioReadRoutes } from './studio/readRoutes';
import { validateAnalyzePayload, validateImportPayload, validateTokenizePayload } from './studio/payloadShape';

function readProjectFile(cwd: string, file: string): string | null {
  try { return fs.readFileSync(path.join(cwd, file), 'utf8'); } catch { return null; }
}
function refreshInstructionsFor(cwd: string) {
  const { registry } = loadProjectRegistry(cwd);
  const { manifest } = buildAtomManifest(cwd, registry);
  return refreshAiInstructions(manifest, (f) => readProjectFile(cwd, f),
    (f, content) => fs.writeFileSync(path.join(cwd, f), content));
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

    if (handleStudioReadRoutes(req, res, url, { cwd, tokenJsonPath, readProjectFile })) {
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

    if (url.pathname === '/api/studio/feedback' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const body = JSON.parse(raw || '{}') as Record<string, unknown>;
        // Accept the flat MCP record_judgment shape; appendJudgment
        // validates subject/decision and refuses to overwrite a
        // corrupted existing log.
        const recorded = appendJudgment(cwd, {
          subject: body.subject,
          decision: body.decision,
          reasons: body.reasons,
          components: body.components,
          tokens: body.tokens,
          errorCodes: body.errorCodes,
          note: body.note,
        });
        const log = readJudgmentLog(cwd);
        sendJson(res, 200, {
          success: true,
          path: JUDGMENT_LOG_RELATIVE_PATH,
          total: recorded.total,
          judgment: recorded.judgment,
          report: summarizeJudgments(log.judgments),
        });
      } catch (err: unknown) {
        sendJson(res, 400, { success: false, error: err instanceof Error ? err.message : 'Invalid judgment payload' });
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
        const ids = (Array.isArray(body.ids) ? body.ids : []) as string[];
        const unknown = ids.filter((x) => typeof x !== 'string' || !COMPONENT_MAP[x]);
        if (ids.length === 0 || unknown.length > 0) { sendJson(res, 400, { success: false, error: `Invalid ids: ${unknown.length ? unknown.join(', ') : '(empty)'} — ids must be a non-empty array of registered component ids.` }); return; }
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
          specErrors: loaded.specErrors,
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
        const body = raw.trim() ? JSON.parse(raw) : {};
        const shapeError = validateAnalyzePayload(body);
        if (shapeError) { sendJson(res, 400, { success: false, error: shapeError }); return; }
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
        const body = JSON.parse(raw || '{}');
        const shapeError = validateTokenizePayload(body);
        if (shapeError) { sendJson(res, 400, { success: false, error: shapeError }); return; }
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
        const body = JSON.parse(raw || '{}');
        const shapeError = validateImportPayload(body);
        if (shapeError) { sendJson(res, 400, { success: false, errors: [shapeError] }); return; }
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

    if (url.pathname === '/api/tokens' && req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const newTokens: unknown = JSON.parse(raw);
        // Validate + compile BEFORE writing: a shape-wrong body used to
        // wipe tokens/tokens.json behind a success response, and a compile
        // failure left the broken document on disk behind a 400.
        if (!isUnifiedTokensDocument(newTokens)) {
          sendJson(res, 400, { success: false, error: 'Invalid tokens document: expected the unified tokens shape (palette.color/spacing/radius, theme.semantic/presets, components). tokens/tokens.json was not changed.' });
          return;
        }
        const compiledCss = compileTokensToCss(newTokens);

        const tokensDir = path.dirname(tokenJsonPath);
        if (!fs.existsSync(tokensDir)) fs.mkdirSync(tokensDir, { recursive: true });
        fs.writeFileSync(tokenJsonPath, JSON.stringify(newTokens, null, 2), 'utf-8');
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
