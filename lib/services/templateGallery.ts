// Template gallery docs generated from the manifest: per template, the
// composition plan, the React code the plan codegen emits, and Figma
// assembly readiness (which components must be synced first).
// docs/template-gallery.md is rendered from this module and a test keeps
// the file in sync, so the gallery cannot drift from the registry.

import {
  planCompositionAssembly,
  validateCompositionRequest,
} from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from './atomManifest';
import { planToReactCode } from './planCodegen';

export interface TemplateGalleryEntry {
  id: string;
  name: string;
  path: string;
  componentRefs: string[];
  tokenRefs: string[];
  nodeCount: number;
  planJson: string;
  reactCode: string;
  /** Components that must be synced into Figma before assembly. */
  figmaSyncRequired: string[];
}

export function buildTemplateGallery(manifest: AtomManifest): TemplateGalleryEntry[] {
  return [...manifest.templates]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((template) => {
      const { plan, report } = validateCompositionRequest(template.plan, manifest);
      if (!plan || !report.ok) {
        throw new Error(
          `template ${template.id} does not validate: ${report.errors.map((e) => `[${e.code}] ${e.path}`).join(', ')}`
        );
      }
      const assembly = planCompositionAssembly(plan, manifest as never, []);
      return {
        id: template.id,
        name: template.name,
        path: template.path,
        componentRefs: template.componentRefs,
        tokenRefs: template.tokenRefs,
        nodeCount: report.nodeCount,
        planJson: JSON.stringify(template.plan, null, 2),
        reactCode: planToReactCode(plan, manifest).trimEnd(),
        figmaSyncRequired: assembly.missingComponentIds,
      };
    });
}

export function renderTemplateGallery(manifest: AtomManifest): string {
  const entries = buildTemplateGallery(manifest);
  const lines: string[] = [
    '# Template gallery',
    '',
    '<!-- Generated from atom.manifest.json by lib/services/templateGallery.ts; do not edit by hand. -->',
    '',
    `Manifest contentHash: \`${manifest.contentHash}\` · templates: ${entries.length}`,
    '',
    'Each template is a validated composition plan: the same JSON assembles',
    'in Figma (after syncing the listed components) and generates the React',
    'code below via `npx atomsystem plan --code <template.json>`.',
    '',
  ];
  for (const entry of entries) {
    lines.push(
      `## ${entry.id} — ${entry.name}`,
      '',
      `- File: \`${entry.path}\` · nodes: ${entry.nodeCount}`,
      `- Components: ${entry.componentRefs.map((c) => `\`${c}\``).join(', ')}`,
      `- Tokens: ${entry.tokenRefs.map((t) => `\`${t}\``).join(', ') || '—'}`,
      `- Figma readiness: sync first → ${entry.figmaSyncRequired.map((c) => `\`${c}\``).join(', ')}`,
      '',
      '### Plan',
      '',
      '```json',
      entry.planJson,
      '```',
      '',
      '### React code',
      '',
      '```tsx',
      entry.reactCode,
      '```',
      ''
    );
  }
  return lines.join('\n');
}
