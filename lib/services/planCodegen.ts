// Plan -> React code generation.
//
// A validated composition plan (the same structure the Figma plugin
// assembles) is emitted as React JSX that imports only registered
// components and binds layout spacing/background to token CSS variables.
// No raw colors/spacing can appear: validation already refused them, and
// this generator only writes var(--atom-*) references from the plan.

import type { CompositionNode, CompositionPlan } from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from './atomManifest';

const LAYOUT_STYLE: Record<string, string> = {
  gapToken: 'gap',
  paddingToken: 'padding',
  backgroundToken: 'background',
  radiusToken: 'borderRadius',
};

function escapeJsxText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/{/g, '&#123;').replace(/}/g, '&#125;');
}

function componentName(id: string, manifest: AtomManifest): string {
  const entry = manifest.components.find((c) => c.id === id);
  if (entry?.sourcePath) return entry.sourcePath.split('/').pop()!.replace(/\.tsx?$/, '');
  if (entry?.figma?.componentSetName) return entry.figma.componentSetName.replace(/[^A-Za-z0-9]/g, '');
  return id.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}

// Real TS prop surfaces differ per component; plan props (variant/type/
// children) are mapped onto props each component actually accepts so the
// emitted JSX typechecks against components/ui (verified by fixture test).
const SUPPORTS_COMPONENT_TYPE = new Set(['Alert', 'Badge', 'Button', 'Chart', 'Input', 'Offcanvas', 'Sidebar', 'Toast']);
const SUPPORTS_VARIANT = new Set(['Alert', 'Badge', 'Button', 'Chart', 'Modal', 'Nav', 'Offcanvas', 'Progress', 'Sidebar', 'ThemeSwitcher', 'Toast', 'TokenSelect']);
const SUPPORTS_VARIABLE = new Set(['Alert', 'Badge', 'Button', 'Card', 'Input', 'Navbar', 'Sheet', 'Sidebar', 'ThemeSwitcher']);
const NO_STYLE = new Set(['Avatar', 'BottomNav', 'Progress', 'Select', 'Separator', 'Sheet', 'Switch']);
const NO_CHILDREN = new Set(['Avatar', 'BottomNav', 'Breadcrumb', 'Checkbox', 'Pagination', 'Progress', 'Rating', 'Select', 'Separator', 'Stepper', 'Switch']);

function renderNode(node: CompositionNode, manifest: AtomManifest, depth: number, used: Set<string>): string[] {
  const name = componentName(node.component, manifest);
  used.add(name);
  const indent = '  '.repeat(depth);
  const attrs: string[] = [];
  const text = typeof node.props?.children === 'string' ? node.props.children : null;
  for (const [key, value] of Object.entries(node.props ?? {})) {
    if (key === 'children') continue;
    if (key === 'componentType' && !SUPPORTS_COMPONENT_TYPE.has(name)) continue;
    if (key === 'variant' && !SUPPORTS_VARIANT.has(name)) {
      if (SUPPORTS_VARIABLE.has(name)) attrs.push(`variable="${String(value)}"`);
      continue;
    }
    if (key === 'variant' && name === 'Separator') continue;
    attrs.push(typeof value === 'string' ? `${key}="${value}"` : `${key}={${JSON.stringify(value)}}`);
  }
  // Required-prop defaults / children mapping so output compiles as-is.
  if (name === 'Select') attrs.push('options={[]}');
  if (name === 'Switch') attrs.push('checked={false}');
  if (name === 'Progress') attrs.push('value={0}');
  // Dogfood round 3: a generated screen must not mount with the sheet
  // already open covering the form; start closed, wire state in the app.
  if (name === 'Sheet') attrs.push('isOpen={false}', 'onClose={() => {}}');
  if (name === 'Avatar' && text) attrs.push(`fallback="${text}"`);
  if (name === 'Checkbox' && text) attrs.push(`label="${text}"`);
  if (name === 'Separator') {
    const v = node.props?.variant;
    if (v === 'horizontal' || v === 'vertical') attrs.push(`orientation="${v}"`);
  }
  if (name === 'Breadcrumb') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label) => `{ label: '${label}' }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  if (name === 'Rating') attrs.push('value={0}');
  if (name === 'Stepper') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    attrs.push(`steps={[${labels.map((l) => `'${l}'`).join(', ')}]}`, 'current={0}');
  }
  if (name === 'Pagination') attrs.push('currentPage={1}', 'totalPages={1}');
  if (name === 'BottomNav') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label, i) => `{ id: 'item-${i}', label: '${label}' }`).join(', ');
    attrs.push(`items={[${items}]}`, `value="item-0"`, 'onValueChange={() => {}}');
  }
  const styleEntries = NO_STYLE.has(name) ? [] : Object.entries(node.layout ?? {})
    .filter(([key]) => key in LAYOUT_STYLE)
    .map(([key, token]) => `${LAYOUT_STYLE[key]}: 'var(${token})'`);
  if (styleEntries.length > 0) attrs.push(`style={{ ${styleEntries.join(', ')} }}`);
  const attrText = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  const showText = text && !NO_CHILDREN.has(name) ? text : null;
  if (childNodes.length === 0) {
    if (name === 'Switch' && text) {
      return [`${indent}<><${name}${attrText} />${escapeJsxText(text)}</>`];
    }
    return showText
      ? [`${indent}<${name}${attrText}>${escapeJsxText(showText)}</${name}>`]
      : [`${indent}<${name}${attrText} />`];
  }
  const lines = [`${indent}<${name}${attrText}>`];
  if (showText) lines.push(`${indent}  ${escapeJsxText(showText)}`);
  for (const child of childNodes) lines.push(...renderNode(child, manifest, depth + 1, used));
  lines.push(`${indent}</${name}>`);
  return lines;
}

/** Emits a self-contained React component module from a validated plan. */
export function planToReactCode(plan: CompositionPlan, manifest: AtomManifest): string {
  const used = new Set<string>();
  const body = renderNode(plan.root, manifest, 2, used);
  const imports = [...used].sort().map((name) => `import { ${name} } from '@/components/ui/${name}';`);
  const fnName = plan.id.split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('') || 'AtomPlan';
  return [
    `// Generated by \`atomsystem plan --code\` from plan "${plan.id}" (manifest ${manifest.contentHash.slice(0, 12)}).`,
    '// Only registered components/props/tokens; edit the plan, not this file.',
    ...imports,
    '',
    `export function ${fnName}() {`,
    '  return (',
    ...body,
    '  );',
    '}',
    '',
  ].join('\n');
}
