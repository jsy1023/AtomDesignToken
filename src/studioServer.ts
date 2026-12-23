import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { compileTokensToCss } from './tokenCompiler';
import { isUnifiedTokensDocument } from '../lib/tokens';
import { StudioRegistry } from '../lib/data/studioData';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  REGISTRY_SAVE_DESTINATIONS,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { blockedDestinations } from '../lib/services/destinationShape';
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
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from '../lib/services/aiInstructions';
import { COMPONENT_MAP, supportModuleImports } from '../lib/services/componentDeps';
import { previewSelection } from '../lib/services/initComponentSelection';
import { caseVariantFile, ensureUiBarrelExport } from '../lib/services/componentScaffold';
import { applyGatewayTheme } from './studioGateway';
import {
  appendJudgment,
  JUDGMENT_LOG_RELATIVE_PATH,
  readJudgmentLog,
  summarizeJudgments,
} from '../lib/services/judgmentFeedback';
import { applyCorsHeaders, isFigmaNullAllowedRequest, readRequestBody, sendJson } from './studio/security';
import { getStudioHtml } from './studio/studioHtml';
import { handleStudioReadRoutes } from './studio/readRoutes';
import { handleStudioGatewayRoutes } from './studio/gatewayRoutes';
import { handleStudioAnalyzeRoutes } from './studio/analyzeRoutes';
import { createExternalChangeWatcher, handleStudioEventsRoute, ssotWatchTargets } from './studio/eventsRoute';
import { getStudioDistDir, openBrowserUrl, readProjectFile, refreshInstructionsFor } from './studio/serverUtils';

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

  const externalChanges = createExternalChangeWatcher({ cwd, targets: ssotWatchTargets(manifestPaths.tokensRelPath) });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    // Origin "null" (Figma plugin, but also any sandboxed iframe on any
    // site) is only trusted for the plugin's own pulls (manifest /
    // registry / tokens) and plan validation. Every other endpoint —
    // writes and studio-UI reads alike — requires a localhost origin
    // (or none).
    const allowFigmaNull = isFigmaNullAllowedRequest(req.method, url.pathname);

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

    if (handleStudioEventsRoute(req, res, url, externalChanges)) return;
    // Own writes re-baseline watched hashes so they don't echo as external.
    if (req.method === 'POST' && url.pathname.startsWith('/api/')) res.once('finish', () => externalChanges.refreshBaseline());

    if (
      handleStudioReadRoutes(req, res, url, {
        cwd,
        tokenJsonPath,
        readProjectFile,
        getPort: () => {
          const addr = server.address();
          return addr && typeof addr === 'object' ? addr.port : null;
        },
      })
    ) {
      return;
    }

    if (handleStudioGatewayRoutes(req, res, url, { cwd })) {
      return;
    }

    if (url.pathname === '/api/studio/plan/validate' && req.method === 'POST') {
      // Validating against the baseline registry would bless plans that
      // reference defaults while the project's real tokens are unreadable.
      const malformedSsotFiles = findMalformedSsotFiles(cwd);
      if (malformedSsotFiles.length > 0) {
        sendJson(res, 409, {
          success: false,
          error: malformedSsotMessage(malformedSsotFiles),
          malformedSsotFiles,
        });
        return;
      }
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
        // Refuse before the first component file lands: saveProjectRegistry
        // already refuses a malformed SSOT, but only after the install loop
        // had written files — a partial install behind a failure response.
        const malformedSsotFiles = findMalformedSsotFiles(cwd);
        if (malformedSsotFiles.length > 0) { sendJson(res, 400, { success: false, error: `${malformedSsotMessage(malformedSsotFiles)} Nothing was written; no components were installed.`, malformedSsotFiles }); return; }
        const preview = previewSelection(ids);
        const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
        const uiDir = path.join(cwd, 'components', 'ui');
        // Plan every write first and check destination shapes before the
        // first one lands: a directory at a component/support/barrel path
        // (or at the manifest the save rewrites afterwards) used to die
        // with a raw EISDIR/ENOTDIR after earlier components were already
        // installed, leaving a partial install behind a failure response.
        const plan: { id: string; fileName: string; destName: string; code: string; supportFiles: { srcName: string; destName: string }[] }[] = [];
        for (const id of preview.installOrder) {
          const fileName = COMPONENT_MAP[id];
          const src = path.join(pkgRoot, 'components', 'ui', fileName);
          if (!fs.existsSync(src)) continue;
          let code = fs.readFileSync(src, 'utf-8');
          if (path.resolve(cwd) !== path.resolve(pkgRoot)) {
            code = code.replace(/from\s+['"]\.\.\/\.\.\/lib\/[^'"]+['"]/g, "from 'atomsystem'");
          }
          const supportFiles = supportModuleImports(code)
            .filter((supportFile) => fs.existsSync(path.join(pkgRoot, 'components', 'ui', supportFile)))
            .map((supportFile) => ({
              srcName: supportFile,
              destName: caseVariantFile(uiDir, supportFile) ?? supportFile,
            }));
          // An existing case-variant file (button.tsx beside the packaged
          // Button.tsx) is the user's component file: installing the
          // packaged name beside it creates a pair git cannot check out
          // on macOS/Windows, so resolve the destination to the variant
          // and keep it, exactly like CLI `add`.
          plan.push({ id, fileName, destName: caseVariantFile(uiDir, fileName) ?? fileName, code, supportFiles });
        }
        const blocked = blockedDestinations(cwd, [
          ...plan.flatMap(({ destName, supportFiles }) => [
            `components/ui/${destName}`,
            ...supportFiles.map((supportFile) => `components/ui/${supportFile.destName}`),
          ]),
          'components/ui/index.ts',
          ...REGISTRY_SAVE_DESTINATIONS,
        ]);
        if (blocked.length > 0) { sendJson(res, 400, { success: false, error: `Cannot install: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.` }); return; }
        fs.mkdirSync(uiDir, { recursive: true });
        const installed: string[] = [];
        const keptExisting: string[] = [];
        for (const { id, destName, code, supportFiles } of plan) {
          // Mirror CLI `add`: an existing components/ui file may carry the
          // designer's own edits, so reinstalling must not silently replace
          // it with the packaged version behind a success response.
          if (fs.existsSync(path.join(uiDir, destName))) {
            keptExisting.push(id);
          } else {
            fs.writeFileSync(path.join(uiDir, destName), code, 'utf-8');
            installed.push(id);
          }
          for (const supportFile of supportFiles) {
            if (!fs.existsSync(path.join(uiDir, supportFile.destName))) {
              fs.copyFileSync(path.join(pkgRoot, 'components', 'ui', supportFile.srcName), path.join(uiDir, supportFile.destName));
            }
          }
          ensureUiBarrelExport(uiDir, destName.replace(/\.tsx$/i, ''));
        }
        const loaded = loadProjectRegistry(cwd);
        saveProjectRegistry(cwd, loaded.registry);
        writeAtomManifest(cwd, loaded.registry);
        refreshInstructionsFor(cwd);
        sendJson(res, 200, { success: true, installed, keptExisting, addedDeps: preview.addedDeps });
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

    if (await handleStudioAnalyzeRoutes(req, res, url, cwd)) {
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

        // Check every destination shape before the first write:
        // tokens.json used to land first, so a directory at
        // css/atom-ui.css / css/tokens.css / atom.manifest.json died
        // with a raw EISDIR after the SSOT had already changed.
        const blocked = blockedDestinations(cwd, [
          manifestPaths.tokensRelPath,
          'css/tokens.css',
          manifestPaths.cssRelPath,
          ATOM_MANIFEST_REL_PATH,
          ...Object.values(AI_INSTRUCTION_TARGETS),
        ]);
        if (blocked.length > 0) {
          sendJson(res, 400, { success: false, error: `Cannot save tokens: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.` });
          return;
        }

        const tokensDir = path.dirname(tokenJsonPath);
        if (!fs.existsSync(tokensDir)) fs.mkdirSync(tokensDir, { recursive: true });
        fs.writeFileSync(tokenJsonPath, JSON.stringify(newTokens, null, 2), 'utf-8');
        writeBundledCssAssets(cwd, compiledCss);
        const { registry } = loadProjectRegistry(cwd);
        const manifestResult = writeAtomManifest(cwd, registry);
        // A token value change moves the manifest contentHash (per-component
        // tokenValueHash), so the generated AI instruction blocks go stale
        // unless refreshed here like every other studio save path does —
        // otherwise the save reports success and `instructions --check`
        // (and CI) fails on drift the designer just created in the studio.
        const instructions = refreshAiInstructions(
          manifestResult.manifest,
          (file) => readProjectFile(cwd, file),
          (file, content) => fs.writeFileSync(path.join(cwd, file), content, 'utf-8')
        );

        sendJson(res, 200, {
          success: true,
          message: 'Tokens and CSS compiled successfully (universal classes preserved)!',
          filesWritten: [
            manifestPaths.tokensRelPath,
            'css/tokens.css',
            manifestPaths.cssRelPath,
            manifestResult.relPath,
            ...instructions.filter((s) => s.updated).map((s) => s.file),
          ],
          templateErrors: manifestResult.templateErrors,
          instructions,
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

  server.on('close', () => externalChanges.close());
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
