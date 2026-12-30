// Shared helpers for plan code generation (React/HTML/Vue emitters).
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../atomManifest';

const LAYOUT_TOKEN_PROP: Record<string, string> = {
  gapToken: 'gap', paddingToken: 'padding',
  backgroundToken: 'background', radiusToken: 'border-radius',
};
// Validated justify spelling is "space-between"; between/around stay
// for hand-built plans that bypass validation.
const LAYOUT_ALIGN: Record<string, string> = {
  start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch',
  'space-between': 'space-between', between: 'space-between', around: 'space-around',
};

function layoutTokenEntries(layout: Record<string, string>): [string, string][] {
  const entries: [string, string][] = [];
  for (const [key, prop] of Object.entries(LAYOUT_TOKEN_PROP)) {
    if (typeof layout[key] === 'string') entries.push([prop, `var(${layout[key]})`]);
  }
  return entries;
}

function layoutAlignEntries(layout: Record<string, string>): [string, string][] {
  const entries: [string, string][] = [];
  if (LAYOUT_ALIGN[layout.align]) entries.push(['align-items', LAYOUT_ALIGN[layout.align]]);
  if (LAYOUT_ALIGN[layout.justify]) entries.push(['justify-content', LAYOUT_ALIGN[layout.justify]]);
  return entries;
}

/**
 * Node-level layout as CSS declarations. Direction/align/justify are
 * part of the validated layout (HTML/Vue and Figma assembly apply
 * them); the React emitter used to emit only the tokens, so a
 * horizontal action row generated as a plain stacked container.
 * gap/align/justify are inert on a block box, and every shipped
 * template declares node gapToken without direction while Figma
 * assembly defaults the same layout to a vertical auto-layout frame
 * with itemSpacing — so any flex-dependent key establishes the flex
 * container (column default, like plan-level layout). A
 * padding/background/radius-only layout stays token-only.
 */
export function nodeLayoutCss(
  layout: Record<string, string> | undefined,
): [string, string][] {
  if (!layout) return [];
  const entries = layoutTokenEntries(layout);
  const needsFlex =
    layout.direction === 'vertical' || layout.direction === 'horizontal' ||
    typeof layout.gapToken === 'string' ||
    LAYOUT_ALIGN[layout.align] !== undefined ||
    LAYOUT_ALIGN[layout.justify] !== undefined;
  if (needsFlex) {
    entries.push(['display', 'flex']);
    entries.push(['flex-direction', layout.direction === 'horizontal' ? 'row' : 'column']);
  }
  return [...entries, ...layoutAlignEntries(layout)];
}

/** CSS declarations as a React style object literal: `{ gap: 'var(--x)' }`. */
export function reactStyleObject(entries: [string, string][]): string {
  const body = entries
    .map(([prop, value]) => `${prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}: '${value}'`)
    .join(', ');
  return `{ ${body} }`;
}

/** Grouped `@/...` import lines for the components a plan used. Values
 * are project-relative module paths without extension: package components
 * live at `components/ui/<File>`, auto-discovered local components at
 * their real sourcePath (e.g. `src/components/shell/LogsaverShell`) —
 * importing those from components/ui generated a module that does not
 * exist behind a validation pass. */
export function reactPlanImports(
  used: Map<string, string>,
  defaultNames: ReadonlySet<string> = new Set(),
): string[] {
  const byFile = new Map<string, { named: string[]; defaults: string[] }>();
  for (const [name, modulePath] of used) {
    const entry = byFile.get(modulePath) ?? { named: [], defaults: [] };
    // A local component that only default-exports its file has no
    // named export to bind; importing { Name } from it fails to
    // build behind a validation pass.
    (defaultNames.has(name) ? entry.defaults : entry.named).push(name);
    byFile.set(modulePath, entry);
  }
  return [...byFile.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([modulePath, { named, defaults }]) => {
      const clause = [
        ...defaults,
        ...(named.length > 0 ? [`{ ${named.join(', ')} }`] : []),
      ].join(', ');
      return `import ${clause} from '@/${modulePath}';`;
    });
}

/** Import module path for a registered component: its manifest
 * sourcePath when known, else the package install location. */
export function componentModulePath(id: string, manifest: AtomManifest): string {
  const entry = manifest.components.find((c) => c.id === id);
  if (entry?.sourcePath) return entry.sourcePath.replace(/\.tsx?$/i, '');
  return `components/ui/${componentName(id, manifest)}`;
}

/**
 * Generated component function name from the plan id. A date-like id
 * ("2026-login") would emit `export function 2026Login`, which does
 * not compile; digit-leading names get a Plan prefix.
 */
export function reactPlanFunctionName(planId: string): string {
  const base = planId.split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
  return !base ? 'AtomPlan' : /^[A-Za-z_$]/.test(base) ? base : `Plan${base}`;
}

/**
 * Plan-level layout as CSS declarations for the outermost wrapper, the
 * same frame the Figma assembly wraps the root in. Without this the
 * validated page background/padding/gap (declared by every shipped
 * template) silently vanished from generated React/HTML/Vue code.
 * Returns [] when the plan declares no layout, so no wrapper is emitted.
 */
export function planLayoutCss(
  layout: Record<string, string> | undefined,
): [string, string][] {
  if (!layout || Object.keys(layout).length === 0) return [];
  const entries: [string, string][] = [
    ['display', 'flex'],
    ['flex-direction', layout.direction === 'horizontal' ? 'row' : 'column'],
  ];
  return [...entries, ...layoutTokenEntries(layout), ...layoutAlignEntries(layout)];
}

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

/** Import-path file basename for a component (verbatim, any casing). */
export function componentName(id: string, manifest: AtomManifest): string {
  const entry = manifest.components.find((c) => c.id === id);
  if (entry?.sourcePath) return entry.sourcePath.split('/').pop()!.replace(/\.tsx?$/, '');
  if (entry?.figma?.componentSetName) return entry.figma.componentSetName.replace(/[^A-Za-z0-9]/g, '');
  return id.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}

/**
 * Exported identifier for a component whose file basename is not already
 * a PascalCase identifier. A designer's own file is commonly kebab-case
 * (metric-badge.tsx) or a case-variant of the scaffold name
 * (metricbadge.tsx / metricBadge.tsx); using the basename as the export
 * emitted `import { metric-badge }` and `<metric-badge>` — invalid JSX
 * behind a validation pass. The registration convention exports
 * PascalCase(id), so derive that; the import path keeps the real file.
 */
export function componentExportName(id: string, fileName: string): string {
  if (/^[A-Z][A-Za-z0-9]*$/.test(fileName)) return fileName;
  const pascal = id.split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
  return pascal || fileName;
}

// Real TS prop surfaces differ per component; plan props (variant/type/
// children) are mapped onto props each component actually accepts so the

/**
 * Visible labels codegen invents when a plan omits them (dialog trigger,
 * dropdown trigger, accordion item, dialog body, loading rows). They
 * follow the node's locale like the components' internal strings
 * (components/ui/labels.ts); hardcoding Korean here generated Korean
 * trigger text into EN/JA screens whose plans validated clean.
 */
const PLAN_DEFAULT_LABELS = {
  open: { ko: '열기', en: 'Open', ja: '開く' },
  menu: { ko: '메뉴', en: 'Menu', ja: 'メニュー' },
  item: { ko: '항목', en: 'Item', ja: '項目' },
  content: { ko: '내용', en: 'Content', ja: '内容' },
  loading: { ko: '불러오는 중…', en: 'Loading…', ja: '読み込み中…' },
  chartLoading: { ko: '차트 불러오는 중…', en: 'Loading chart…', ja: 'チャートを読み込み中…' },
  commandLoading: { ko: '명령 불러오는 중…', en: 'Loading commands…', ja: 'コマンドを読み込み中…' },
} as const;

export type PlanDefaultLabel = keyof typeof PLAN_DEFAULT_LABELS;

export function planDefaultLabel(locale: unknown, key: PlanDefaultLabel): string {
  const labels = PLAN_DEFAULT_LABELS[key];
  return locale === 'en' || locale === 'ja' ? labels[locale] : labels.ko;
}
