// Plan MCP tools: validate, fix, codegen, project audit.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import fs from 'fs';
import path from 'path';
import { auditTokenUsage } from '../../../lib/services/tokenAudit';
import { buildTokenCleanupReport, collectTokenCleanupSources } from '../../../lib/services/tokenCleanup';
import { auditTokenContrast } from '../../../lib/services/tokenContrast';
import { fixCompositionPlan } from '../../../lib/services/planFix';
import { PLAN_CODE_FORMATS, planToCode, type PlanCodeFormat } from '../../../lib/services/planCodegen';
import { validateCompositionRequest } from '../../../packages/figma-plugin/src/compositionPlan';
import { scanAndRefactorDirectory } from '../../refactorEngine';
import { McpToolError, manifestDrift, optionalString, requirePlan , type ToolHandler } from './shared';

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
    return {
      format,
      valid: true,
      code: planToCode(plan, project.manifest, format as PlanCodeFormat),
      usedComponents: report.usedComponents,
      usedTokens: report.usedTokens,
      installCommand:
        report.usedComponents.length > 0
          ? `npx atomsystem add ${report.usedComponents.map((c) => c.id).join(' ')}`
          : null,
    };
  },

  audit_project(project, args) {
    const targetDir = optionalString(args, 'targetDir');
    const scanRoot = targetDir ? path.resolve(project.cwd, targetDir) : project.cwd;
    if (scanRoot !== project.cwd && !scanRoot.startsWith(`${project.cwd}${path.sep}`)) {
      throw new McpToolError('"targetDir" must stay inside the project directory.');
    }
    const refactor = fs.existsSync(scanRoot)
      ? scanAndRefactorDirectory(scanRoot, {
          fix: false,
          suggest: true,
          rawHtmlHints: true,
          tokensDoc: project.tokens,
        })
      : { scannedFiles: 0, totalMatches: 0, fixedFiles: 0, matches: [] };
    const contrast = auditTokenContrast(project.tokens);
    const tokenAudit = auditTokenUsage(project.manifest);
    // Binding-unused alone would invite deleting live source-referenced
    // tokens; split out source-used/foundation/truly-unused for agents.
    const cleanup = buildTokenCleanupReport(project.manifest, collectTokenCleanupSources(project.cwd));
    const drift = manifestDrift(project);
    return {
      targetDir: path.relative(project.cwd, scanRoot) || '.',
      hardcoded: {
        scannedFiles: refactor.scannedFiles,
        totalMatches: refactor.totalMatches,
        matches: refactor.matches.slice(0, 100),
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
      manifestDrift: drift,
    };
  },

};
