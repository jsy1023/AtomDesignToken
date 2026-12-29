import http from 'http';
import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from './tokenCompiler';
import {
  emptiedTokenSectionsMessage,
  findEmptiedTokenSections,
  isUnifiedTokensDocument,
} from '../lib/tokens';
import { StudioRegistry } from '../lib/data/studioData';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { blockedDestinations, destinationsOutsideProject } from '../lib/services/destinationShape';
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
import { handleStudioInstallRoute } from './studio/installRoute';
import { createExternalChangeWatcher, handleStudioEventsRoute, ssotWatchTargets } from './studio/eventsRoute';
import { getStudioDistDir, openBrowserUrl, readProjectFile, refreshInstructionsFor } from './studio/serverUtils';
import { parseJsonStrict } from '../packages/figma-plugin/src/strictJson';
import {
  findSemanticPresetDivergence,
  findSsotReferenceIssues,
  hasSsotReferenceIssues,
  semanticPresetDivergenceMessage,
  ssotReferenceIssuesMessage,
} from '../lib/services/tokenReferenceAudit';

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
      // A manifest built around a typo'd alias registers phantom token
      // ids, so validation would bless a plan bound to a token that
      // resolves to nothing. Same refusal as the CLI/MCP plan gates.
      const referenceIssues = findSsotReferenceIssues(cwd);
      if (hasSsotReferenceIssues(referenceIssues)) {
        sendJson(res, 409, {
          success: false,
          error: ssotReferenceIssuesMessage(referenceIssues),
          unresolved: referenceIssues.unresolved,
          unknownActiveTheme: referenceIssues.unknownActiveTheme,
          divergence: referenceIssues.divergence,
        });
        return;
      }
      // An invalid component spec (syntax error, missing export) is still
      // registered by name, so validation blessed plans assembling the
      // broken file while the CLI/MCP plan gates refuse. Same refusal.
      const loaded = loadProjectRegistry(cwd);
      if (loaded.specErrors.length > 0) {
        const lines = loaded.specErrors
          .flatMap((e) => e.errors.map((err) => `${e.file}: ${err}`))
          .slice(0, 3)
          .join('; ');
        sendJson(res, 409, {
          success: false,
          error:
            `무효한 컴포넌트 스펙 ${loaded.specErrors.length}건 — ${lines}. ` +
            'Plan was not validated against a registry check/doctor refuse. ' +
            'Fix or remove the file above, run `npx atomsystem sync`, then retry.',
          specErrors: loaded.specErrors,
        });
        return;
      }
      try {
        const raw = await readRequestBody(req);
        const body = parseJsonStrict(raw || '{}') as { request?: unknown; requestText?: unknown };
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
        const { manifest } = buildAtomManifest(cwd, loaded.registry);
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
        const body = parseJsonStrict(raw || '{}') as { themeId?: unknown };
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
        const body = parseJsonStrict(raw || '{}') as Record<string, unknown>;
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
        const body = parseJsonStrict(raw || '{}') as {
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
            confineToProject: true,
            tokensJson: formattedTokens,
            cssString: typeof body.cssString === 'string' ? body.cssString : undefined,
          });
          sendJson(res, 200, {
            success: true,
            filesWritten: result.filesWritten,
            registry: result.registry,
            templateErrors: result.templateErrors,
            specErrors: result.specErrors,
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
        const parsed = parseJsonStrict(raw || '{}') as any;
        const spec = parsed?.spec && typeof parsed.spec === 'object' ? parsed.spec : parsed;
        const result = submitComponentSpec(cwd, spec, { confineToProject: true });
        sendJson(res, result.success ? 200 : 400, result);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid component JSON';
        sendJson(res, 400, { success: false, errors: [msg] });
      }
      return;
    }

    if (await handleStudioInstallRoute(req, res, url, cwd)) {
      return;
    }

    // 4. Auto-discover components/ui/* and recompile artifacts
    if (url.pathname === '/api/studio/sync' && req.method === 'POST') {
      try {
        const loaded = loadProjectRegistry(cwd);
        const saved = saveProjectRegistry(cwd, loaded.registry, { confineToProject: true });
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
        const newTokens: unknown = parseJsonStrict(raw);
        // Validate + compile BEFORE writing: a shape-wrong body used to
        // wipe tokens/tokens.json behind a success response, and a compile
        // failure left the broken document on disk behind a 400.
        if (!isUnifiedTokensDocument(newTokens)) {
          sendJson(res, 400, { success: false, error: 'Invalid tokens document: expected the unified tokens shape (palette.color/spacing/radius, theme.semantic/presets, components). tokens/tokens.json was not changed.' });
          return;
        }
        // Shape alone passes a stale/partial document whose sections
        // failed to load (all `{}`); saving it would erase the palette,
        // presets, and registered components behind success.
        if (fs.existsSync(tokenJsonPath)) {
          let existing: unknown = null;
          try {
            existing = parseJsonStrict(fs.readFileSync(tokenJsonPath));
          } catch {
            existing = null;
          }
          if (isUnifiedTokensDocument(existing)) {
            const emptied = findEmptiedTokenSections(existing, newTokens);
            if (emptied.length > 0) {
              sendJson(res, 400, { success: false, error: emptiedTokenSectionsMessage(emptied) });
              return;
            }
          }
        }
        // A semantic edit the active preset overrides (the quick-token
        // editor writes theme.semantic.primary) compiles clean while
        // the preset block paints over it; refuse before writing, with
        // the remedy, instead of toasting a successful recompile.
        const divergence = findSemanticPresetDivergence(newTokens);
        if (divergence.length > 0) {
          sendJson(res, 400, {
            success: false,
            error: `${semanticPresetDivergenceMessage(divergence)} tokens/tokens.json was not changed.`,
          });
          return;
        }
        const compiledCss = compileTokensToCss(newTokens);

        // Check every destination shape before the first write:
        // tokens.json used to land first, so a directory at
        // css/atom-ui.css / css/tokens.css / atom.manifest.json died
        // with a raw EISDIR after the SSOT had already changed.
        const blocked = [
          ...destinationsOutsideProject(cwd, [
            manifestPaths.tokensRelPath,
            'css/tokens.css',
            manifestPaths.cssRelPath,
            ATOM_MANIFEST_REL_PATH,
            ...Object.values(AI_INSTRUCTION_TARGETS),
          ]),
          ...blockedDestinations(cwd, [
            manifestPaths.tokensRelPath,
            'css/tokens.css',
            manifestPaths.cssRelPath,
            ATOM_MANIFEST_REL_PATH,
            ...Object.values(AI_INSTRUCTION_TARGETS),
          ]),
        ];
        if (blocked.length > 0) {
          sendJson(res, 400, { success: false, error: `Cannot save tokens: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.` });
          return;
        }

        const tokensDir = path.dirname(tokenJsonPath);
        if (!fs.existsSync(tokensDir)) fs.mkdirSync(tokensDir, { recursive: true });
        fs.writeFileSync(tokenJsonPath, JSON.stringify(newTokens, null, 2), 'utf-8');
        writeBundledCssAssets(cwd, compiledCss);
        const { registry, specErrors } = loadProjectRegistry(cwd);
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
          specErrors,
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
