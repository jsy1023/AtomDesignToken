// Execution MCP tools: theme, install, doctor, judgment feedback.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { BLOCK_MAP, COMPONENT_MAP, resolveAddName, transitiveComponentDeps } from '../../../lib/services/componentDeps';
import { missingComponentDeps, runDoctor, runDoctorChecks } from '../../../lib/services/doctor';
import { GLOBAL_CSS_CANDIDATES, ensureLocalCssLinked } from '../../cssLinker';
import { componentDestinations, componentModuleCollisions, componentSources, installUiComponent, installedComponentFileName } from '../../commands/add';
import { missingExternalPackages } from '../../../lib/services/externalPackages';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, blockedDestinations, refreshManifest } from '../../commands/context';
import { applyGatewayTheme } from '../../studioGateway';
import { findMalformedSsotFiles, malformedSsotMessage } from '../../../lib/services/studioRegistryServer';
import { findSemanticPresetDivergence, findSsotReferenceIssues, formatSsotReferenceIssueLines, hasSsotReferenceIssues, ssotReferenceIssuesMessage } from '../../../lib/services/tokenReferenceAudit';
import { JUDGMENT_LOG_RELATIVE_PATH, appendJudgment, formatJudgmentLines, readJudgmentLog, summarizeJudgments } from '../../../lib/services/judgmentFeedback';
import { McpToolError, requireString, optionalString, optionalStringArray, assertDestinationsInsideProject, assertPathInsideProject, targetRoot, quiet, themePresets , type ToolHandler } from './shared';
import { writeMcpConfig } from './config';

export const executionHandlers: Record<string, ToolHandler> = {
  apply_theme(project, args) {
    const themeId = requireString(args, 'themeId');
    const dryRun = args.dryRun === true;
    const root = targetRoot(project, args);
    const { activeThemeId, presets } = themePresets(project, root);
    // Preset ids are lowercase; get_recipe/install_components case-fold
    // their ids, so "Ocean-Blue" must not read as an unknown preset here.
    const preset = presets.find((p) => p.id.toLowerCase() === themeId.toLowerCase());
    if (!preset) {
      throw new McpToolError(
        `Unknown theme preset "${themeId}". ${presets.length} presets are registered in tokens/tokens.json (see get_project_status themePresets).`,
      );
    }
    const wouldWrite = [
      'tokens/tokens.json',
      'css/tokens.css',
      'css/atom-ui.css',
      'atom.manifest.json',
      'AI instruction blocks (existing AGENTS.md/CLAUDE.md/GEMINI.md/.cursorrules)',
    ];
    // The write set below must stay inside the project even when a
    // destination file itself is a symlink to outside it.
    assertDestinationsInsideProject(root, [
      'tokens/tokens.json',
      'css/tokens.css',
      'css/atom-ui.css',
      ...REFRESH_MANIFEST_DESTINATIONS,
    ]);
    if (dryRun) {
      // Preview the semantic edits the apply would revert to preset
      // values, so the agent can warn before writing (the real apply
      // reports the same field from applyGatewayTheme).
      let overwrittenSemantic: ReturnType<typeof findSemanticPresetDivergence> = [];
      try {
        overwrittenSemantic = findSemanticPresetDivergence(
          JSON.parse(fs.readFileSync(path.join(root, 'tokens', 'tokens.json'), 'utf-8')),
        );
      } catch {
        overwrittenSemantic = [];
      }
      return { dryRun: true, themeId: preset.id, name: preset.name, mode: preset.mode, activeThemeId, wouldWrite, overwrittenSemantic, specErrors: project.specErrors };
    }
    // Applying resyncs the manifest from the SSOT; a malformed SSOT
    // falls back to baseline defaults and would drop custom tokens.
    const malformedFiles = findMalformedSsotFiles(root);
    if (malformedFiles.length > 0) {
      throw new McpToolError(`${malformedSsotMessage(malformedFiles)} Nothing was written; the theme was not applied and atom.manifest.json was not regenerated from defaults.`);
    }
    const { result, log } = quiet(() => applyGatewayTheme(root, preset.id));
    return {
      dryRun: false,
      themeId: result.themeId,
      name: result.name,
      mode: result.mode,
      previousThemeId: activeThemeId,
      // Semantic edits the active preset was covering, reverted to the
      // preset value by this apply — never drop them behind a success.
      overwrittenSemantic: result.overwrittenSemantic,
      // Regeneration around an invalid spec must not read as clean.
      specErrors: result.specErrors,
      wrote: wouldWrite,
      manifestDriftOk: result.status.ssot.driftOk,
      contentHash: result.status.ssot.contentHash,
      doctor: {
        pass: result.status.doctor.pass,
        warn: result.status.doctor.warn,
        fail: result.status.doctor.fail,
      },
      log,
    };
  },

  install_components(project, args) {
    const dryRun = args.dryRun === true;
    const force = args.force === true;
    const root = targetRoot(project, args);
    if (!Array.isArray(args.ids) || args.ids.length === 0) {
      throw new McpToolError('"ids" is required and must be a non-empty array of component ids.');
    }
    const requested: string[] = [];
    for (const raw of args.ids) {
      if (typeof raw !== 'string' || !raw.trim()) {
        throw new McpToolError('"ids" must contain only non-empty component id strings.');
      }
      const resolved = resolveAddName(raw);
      if (!resolved || !COMPONENT_MAP[resolved.name]) {
        const isBlock = resolved ? !!BLOCK_MAP[resolved.name] : false;
        throw new McpToolError(
          isBlock
            ? `"${raw}" is a block, not a component; install it with: npx atomsystem add ${resolved!.name}`
            : `Unknown component "${raw}". Registered ids: ${Object.keys(COMPONENT_MAP).sort().join(', ')}`,
        );
      }
      if (!requested.includes(resolved.name)) requested.push(resolved.name);
    }
    const { installOrder } = transitiveComponentDeps(requested);
    const uiDir = assertPathInsideProject(root, path.join('components', 'ui'), 'components/ui');
    // The on-disk name may be the user's case variant (button.tsx):
    // installUiComponent keeps that file, so planning/reporting the
    // packaged Button.tsx would claim an install that never landed.
    const fileOf = (id: string) => installedComponentFileName(root, id) ?? COMPONENT_MAP[id];
    const statusOf = (id: string) =>
      fs.existsSync(path.join(uiDir, fileOf(id))) ? 'exists' : 'missing';
    const plan = installOrder.map((id) => ({
      id,
      file: `components/ui/${fileOf(id)}`,
      before: statusOf(id),
      action: statusOf(id) === 'missing' ? 'install' : force ? 'overwrite' : 'keep',
    }));
    // Same pre-write destination check as CLI add / studio install: a
    // directory at a component path counted as "kept" behind success,
    // and a directory at atom.manifest.json died with a raw EISDIR
    // after earlier components were already installed.
    assertDestinationsInsideProject(root, [
      ...componentDestinations(requested, root),
      ...REFRESH_MANIFEST_DESTINATIONS,
    ]);
    const blocked = blockedDestinations(root, [
      ...componentDestinations(requested, root),
      ...REFRESH_MANIFEST_DESTINATIONS,
    ]);
    if (blocked.length > 0) {
      throw new McpToolError(
        `Cannot install: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.`,
      );
    }
    // Same-name module files (button.ts) would shadow the installed
    // .tsx in extensionless imports; CLI add / recipe / init / studio
    // refuse before writing, but here installUiComponent refused the
    // copy while the result still claimed the component installed.
    const collisions = componentModuleCollisions(requested, root);
    if (collisions.length > 0) {
      throw new McpToolError(
        `Cannot install: ${collisions.join('; ')}. Nothing was written — rename or move the shadowing file and retry.`,
      );
    }
    // Copied components keep their imports: like CLI add and the
    // studio install route, name packages the project has not
    // declared (e.g. lucide-react) instead of a clean "installed"
    // that only fails at the designer's next build.
    const missingPackages = missingExternalPackages(root, componentSources(requested));
    if (dryRun) {
      return { dryRun: true, requested, installOrder, plan, missingPackages, wouldWrite: plan.filter((p) => p.action !== 'keep').map((p) => p.file) };
    }
    // Installing regenerates the manifest from the SSOT; a malformed
    // SSOT falls back to baseline defaults and would drop custom tokens.
    const malformedFiles = findMalformedSsotFiles(root);
    if (malformedFiles.length > 0) {
      throw new McpToolError(`${malformedSsotMessage(malformedFiles)} Nothing was installed and atom.manifest.json was not regenerated from defaults.`);
    }
    // Same regeneration around unresolved references would register
    // phantom token ids in the manifest/guides behind success.
    const referenceIssues = findSsotReferenceIssues(root);
    if (hasSsotReferenceIssues(referenceIssues)) {
      throw new McpToolError(`${ssotReferenceIssuesMessage(referenceIssues)} — ${formatSsotReferenceIssueLines(referenceIssues).slice(0, 3).join('; ')}. Nothing was installed and atom.manifest.json was not regenerated around unresolved references.`);
    }
    const visited = new Set<string>();
    const { result: refreshed, log } = quiet(() => {
      for (const id of requested) installUiComponent(root, id, visited, force);
      return refreshManifest(root);
    });
    return {
      dryRun: false,
      requested,
      installed: plan.filter((p) => p.action === 'install').map((p) => p.id),
      overwritten: plan.filter((p) => p.action === 'overwrite').map((p) => p.id),
      kept: plan.filter((p) => p.action === 'keep').map((p) => p.id),
      files: plan.map((p) => p.file),
      manifestRefreshed: true,
      missingPackages,
      // The regenerated manifest drops malformed templates and invalid
      // *.atom.json specs; name them in the result instead of letting
      // the install read as fully clean (CLI writers exit 1 for this).
      templateErrors: refreshed.templateErrors,
      specErrors: refreshed.specErrors,
      log,
    };
  },

  run_doctor(project, args) {
    const fix = args.fix === true;
    const dryRun = args.dryRun === true;
    const root = targetRoot(project, args);
    if (!fix || dryRun) {
      const checks = runDoctorChecks(root);
      const summary = {
        pass: checks.filter((c) => c.status === 'pass').length,
        warn: checks.filter((c) => c.status === 'warn').length,
        fail: checks.filter((c) => c.status === 'fail').length,
      };
      return {
        cwd: root,
        dryRun,
        fix: false,
        ok: summary.fail === 0,
        checks,
        summary,
        fixed: [],
        wouldFix: checks.filter((c) => c.status !== 'pass' && c.fixable).map((c) => c.id),
      };
    }
    // Doctor repairs write the SSOT/CSS copies, the global CSS link,
    // tsconfig, missing components, .mcp.json, and the manifest/guide
    // refresh; none of those destinations may be a symlink out of the
    // project (the CLI keeps shared-file symlinks, MCP writes are
    // confined to the root the server was started for).
    const { missing, barrelMissing } = missingComponentDeps(root);
    const doctorComponentIds = [
      ...new Set([
        ...Object.values(missing).flat().filter((id) => COMPONENT_MAP[id]),
        ...barrelMissing,
      ]),
    ];
    assertDestinationsInsideProject(root, [
      'tokens/tokens.json',
      'css/atom-ui.css',
      ...GLOBAL_CSS_CANDIDATES,
      'tsconfig.json',
      '.mcp.json',
      ...componentDestinations(doctorComponentIds, root),
      ...Object.values(missing).flat()
        .filter((id) => !COMPONENT_MAP[id])
        .map((id) => `components/ui/${id}.ts`),
      ...REFRESH_MANIFEST_DESTINATIONS,
    ]);
    const { result, log } = quiet(() =>
      runDoctor(root, {
        fix: true,
        fixers: {
          pkgRoot: PKG_ROOT,
          linkCss: ensureLocalCssLinked,
          writeMcpConfig,
          installComponent: (dir, id) => installUiComponent(dir, id),
        },
      }),
    );
    return { ...result, dryRun: false, fix: true, log };
  },

  record_judgment(project, args) {
    const root = targetRoot(project, args);
    // Confine the log write to the project root (lexical + symlink).
    assertPathInsideProject(root, JUDGMENT_LOG_RELATIVE_PATH, 'judgmentLog');
    const subject = requireString(args, 'subject');
    if (args.decision !== 'approve' && args.decision !== 'reject') {
      throw new McpToolError('"decision" is required and must be "approve" or "reject".');
    }
    const judgment = {
      subject,
      decision: args.decision,
      reasons: optionalStringArray(args, 'reasons'),
      components: optionalStringArray(args, 'components'),
      tokens: optionalStringArray(args, 'tokens'),
      errorCodes: optionalStringArray(args, 'errorCodes'),
      note: optionalString(args, 'note'),
    };
    let recorded;
    try {
      recorded = appendJudgment(root, judgment);
    } catch (err) {
      throw new McpToolError(err instanceof Error ? err.message : String(err));
    }
    const log = readJudgmentLog(root);
    return {
      recorded: true,
      path: JUDGMENT_LOG_RELATIVE_PATH,
      total: recorded.total,
      judgment: recorded.judgment,
      report: summarizeJudgments(log.judgments),
    };
  },

  get_feedback_report(project, args) {
    const root = targetRoot(project, args);
    assertPathInsideProject(root, JUDGMENT_LOG_RELATIVE_PATH, 'judgmentLog');
    const threshold =
      typeof args.threshold === 'number' && Number.isFinite(args.threshold)
        ? Math.max(1, Math.floor(args.threshold))
        : undefined;
    const log = readJudgmentLog(root);
    const report = summarizeJudgments(log.judgments, { threshold });
    return {
      path: JUDGMENT_LOG_RELATIVE_PATH,
      exists: log.exists,
      errors: log.errors,
      report,
      lines: formatJudgmentLines(report),
    };
  },
};
