// Plan -> code generation (React JSX, semantic HTML, Vue SFC).
//
// A validated composition plan (the same structure the Figma plugin
// assembles) is emitted as code that imports only registered components
// and binds layout spacing/background to token CSS variables. No raw
// colors/spacing can appear: validation already refused them, and these
// generators only write var(--atom-*) references from the plan.
//
// Implementation lives in ./planCodegen/ (shared, react, alias, html,
// htmlShared, htmlForm, htmlDisplay, htmlStructured); this module is the
// stable public surface for the CLI, MCP server, and services.

import type { CompositionPlan } from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from './atomManifest';
import { planToReactCode } from './planCodegen/react';
import { planToHtmlCode, planToVueCode } from './planCodegen/html';
import type { AtAliasStatus } from './planCodegen/alias';

export { planToReactCode } from './planCodegen/react';
export { planToHtmlCode, planToVueCode } from './planCodegen/html';
export { AT_ALIAS_FIX, atAliasStatus, formatMissingComponentWarnings, missingInstalledComponents, type AtAliasStatus } from './planCodegen/alias';

export type PlanCodeFormat = 'react' | 'html' | 'vue';
export const PLAN_CODE_FORMATS: PlanCodeFormat[] = ['react', 'html', 'vue'];

/** Format-dispatching codegen shared by the CLI and the MCP server. */
export function planToCode(
  plan: CompositionPlan,
  manifest: AtomManifest,
  format: PlanCodeFormat,
  options?: { aliasStatus?: AtAliasStatus },
): string {
  if (format === 'html') return planToHtmlCode(plan, manifest);
  if (format === 'vue') return planToVueCode(plan, manifest);
  return planToReactCode(plan, manifest, options);
}
