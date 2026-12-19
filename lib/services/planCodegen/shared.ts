// Shared helpers for plan code generation (React/HTML/Vue emitters).
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../atomManifest';

export const LAYOUT_STYLE: Record<string, string> = {
  gapToken: 'gap',
  paddingToken: 'padding',
  backgroundToken: 'background',
  radiusToken: 'borderRadius',
};

export function escapeJsxAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function escapeJsxText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/{/g, '&#123;').replace(/}/g, '&#125;');
}

// The plan id is free-form text (validation accepts any non-empty
// string) and lands in the generated-file header comment: a newline
// would inject lines into the React file and "-->" would break out of
// the HTML/Vue comment into live markup. JSON quoting escapes control
// characters and quotes; collapsing "--" runs and escaping "<" keeps
// the id inside the comment. Normal ids render unchanged ("login-demo").
export function planIdForComment(id: string): string {
  return JSON.stringify(id.replace(/-{2,}/g, '-').replace(/[\u2028\u2029]/g, ' '))
    .replace(/</g, '\\u003c');
}

export function componentName(id: string, manifest: AtomManifest): string {
  const entry = manifest.components.find((c) => c.id === id);
  if (entry?.sourcePath) return entry.sourcePath.split('/').pop()!.replace(/\.tsx?$/, '');
  if (entry?.figma?.componentSetName) return entry.figma.componentSetName.replace(/[^A-Za-z0-9]/g, '');
  return id.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}

// Real TS prop surfaces differ per component; plan props (variant/type/
// children) are mapped onto props each component actually accepts so the
