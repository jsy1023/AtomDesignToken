// Plan MCP tools: validate, fix, codegen, project audit.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { auditTokenUsage } from '../../../lib/services/tokenAudit';
import { buildTokenCleanupReport, collectTokenCleanupSources } from '../../../lib/services/tokenCleanup';
import { auditTokenContrast } from '../../../lib/services/tokenContrast';
import { fixCompositionPlan } from '../../../lib/services/planFix';
import {
  formatMissingComponentWarnings,
  PLAN_CODE_FORMATS,
  planToCode,
  type PlanCodeFormat,
} from '../../../lib/services/planCodegen';
import { isAddInstallableComponent } from '../../../lib/services/componentDeps';
import { validateCompositionRequest } from '../../../packages/figma-plugin/src/compositionPlan';
import { scanAndRefactorDirectory } from '../../refactorEngine';
import { scanSlopTargets } from '../../../lib/services/slopScan';
import { McpToolError, manifestDrift, optionalString, projectCodeAlias, requirePlan , type ToolHandler } from './shared';

export const planHandlers: Record<string, ToolHandler> = {
  validate_plan(project, args) {
    const { plan, report } = validateCompositionRequest(requirePlan(args), project.manifest);
    return {
      valid: report.ok,
      errors: report.errors,
      mappings: report.mappings,
      usedComponents: report.usedComponents,
      usedTokens: report.usedTokens,
      nodeCount: report.nodeCount,
      manifestContentHash: report.manifestContentHash,
      plan,
    };
  },

  fix_plan(project, args) {
    const result = fixCompositionPlan(requirePlan(args), project.manifest);
    return {
      ok: result.ok,
      fixedPlan: result.fixed,
      changes: result.fixes,
      remainingErrors: result.report.errors,
      mappings: result.report.mappings,
    };
  },

  generate_code_from_plan(project, args) {
    const format = optionalString(args, 'format') ?? 'react';
    if (!PLAN_CODE_FORMATS.includes(format as PlanCodeFormat)) {
      throw new McpToolError(
        `format "${format}" is not supported; use one of: ${PLAN_CODE_FORMATS.join(', ')}.`,
      );
    }
    const { plan, report } = validateCompositionRequest(requirePlan(args), project.manifest);
    if (!plan || !report.ok) {
      // Structured failure: the agent fixes the plan and retries instead of
      // receiving code built from an invalid/off-system plan.
      return {
        __mcpError: true,
        valid: false,
        errors: report.errors,
        mappings: report.mappings,
        hint: 'Fix the errors (or call fix_plan) and retry; code is only generated from a valid plan.',
      };
    }
    // Same warnings as CLI plan --code: generated React imports are
    // '@/components/ui/*', but init creates no tsconfig alias, so an
    // agent that only installs the missing components still gets a bare
    // TS2307 on every import. Surface it in warnings and the code header.
    const warnings: string[] = [];
    let aliasStatus: ReturnType<typeof projectCodeAlias>['aliasStatus'] | undefined;
    if (format === 'react') {
      warnings.push(...formatMissingComponentWarnings(plan, project.manifest, 'en'));
      const alias = projectCodeAlias(project.cwd);
      aliasStatus = alias.aliasStatus;
      warnings.push(...alias.warnings);
    }
    return {
      format,
      valid: true,
      warnings,
      code: planToCode(plan, project.manifest, format as PlanCodeFormat, { aliasStatus }),
      usedComponents: report.usedComponents,
      usedTokens: report.usedTokens,
      installCommand: (() => {
        // Custom SSOT components cannot be added; only name installable ids.
        const installable = report.usedComponents.map((c) => c.id).filter(isAddInstallableComponent);
        return installable.length > 0 ? `npx atomsystem add ${installable.join(' ')}` : null;
      })(),
    };
  },

  audit_project(project, args) {
    const targetDir = optionalString(args, 'targetDir');
    const scanRoot = targetDir ? path.resolve(project.cwd, targetDir) : project.cwd;
    if (scanRoot !== project.cwd && !scanRoot.startsWith(`${project.cwd}${path.sep}`)) {
      throw new McpToolError('"targetDir" must stay inside the project directory.');
    }
    // A typo'd targetDir must not read as a clean audit (0 files, 0 findings).
    if (!fs.existsSync(scanRoot)) {
      throw new McpToolError(`"targetDir" does not exist: ${targetDir}`);
    }
    const refactor = scanAndRefactorDirectory(scanRoot, {
      fix: false,
      suggest: true,
      rawHtmlHints: true,
      tokensDoc: project.tokens,
    });
    const contrast = auditTokenContrast(project.tokens);
    const tokenAudit = auditTokenUsage(project.manifest);
    // Binding-unused alone would invite deleting live source-referenced
    // tokens; split out source-used/foundation/truly-unused for agents.
    const cleanup = buildTokenCleanupReport(project.manifest, collectTokenCleanupSources(project.cwd));
    const drift = manifestDrift(project);
    // Anti-AI-Slop findings (1220 Task 3): same scan as `check slop`,
    // installed components/ui exempt inside the walker.
    const slop = scanSlopTargets(project.cwd, [path.relative(project.cwd, scanRoot) || '.']);
    return {
      targetDir: path.relative(project.cwd, scanRoot) || '.',
      hardcoded: {
        scannedFiles: refactor.scannedFiles,
        totalMatches: refactor.totalMatches,
        matches: refactor.matches.slice(0, 100),
        scanErrors: refactor.errors,
      },
      contrast: {
        pairs: contrast,
        aaViolations: contrast.filter((p) => !p.aa),
      },
      tokens: {
        totalTokens: tokenAudit.totalTokens,
        usedCount: tokenAudit.usedTokens.length,
        unusedTokens: tokenAudit.unusedTokens,
        sourceUsedTokens: cleanup.entries.filter((e) => e.classification === 'source-used').map((e) => e.token),
        foundationTokens: cleanup.entries.filter((e) => e.classification === 'palette-foundation').map((e) => e.token),
        trulyUnusedTokens: cleanup.trulyUnused,
      },
      slop: {
        scannedFiles: slop.scannedFiles,
        errors: slop.errors,
        warnings: slop.warnings,
        // 0 scanned files (e.g. only exempt components/ui) is not a pass.
        ...(slop.scannedFiles === 0
          ? { warning: 'no scannable source files under targetDir; findings are empty because nothing was scanned' }
          : {}),
      },
      slopFindings: slop.findings.slice(0, 100),
      malformedSsotFiles: project.malformedSsotFiles,
      ssotReferenceIssues: project.ssotReferenceIssues,
      semanticPresetDivergence: project.semanticPresetDivergence,
      specErrors: project.specErrors,
      manifestDrift: drift,
    };
  },

};
