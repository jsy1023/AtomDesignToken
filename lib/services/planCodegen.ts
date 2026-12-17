// Plan -> React code generation.
//
// A validated composition plan (the same structure the Figma plugin
// assembles) is emitted as React JSX that imports only registered
// components and binds layout spacing/background to token CSS variables.
// No raw colors/spacing can appear: validation already refused them, and
// this generator only writes var(--atom-*) references from the plan.

import type { CompositionNode, CompositionPlan } from '../../packages/figma-plugin/src/compositionPlan';
import { parsePlanOptions } from '../../packages/figma-plugin/src/planOptions';
import type { AtomManifest } from './atomManifest';

const LAYOUT_STYLE: Record<string, string> = {
  gapToken: 'gap',
  paddingToken: 'padding',
  backgroundToken: 'background',
  radiusToken: 'borderRadius',
};

function escapeJsxAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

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
const SUPPORTS_VARIANT = new Set(['Alert', 'Badge', 'BottomNav', 'Button', 'Chart', 'Nav', 'Progress', 'Sidebar', 'ThemeSwitcher', 'Toast', 'TokenSelect']);
const SUPPORTS_VARIABLE = new Set(['Alert', 'Badge', 'Button', 'Card', 'Input', 'Navbar', 'Sheet', 'Sidebar']);
// Plan props are generic (every manifest component lists variant/type/size/
// status), but the real prop surfaces are not: emitting size/status/type
// blindly produced JSX that does not compile for most components
// (e.g. <Accordion size="md" />, <Button type="solid" />). Only emit a
// plan prop when the component actually accepts it with that value.
const SUPPORTS_SIZE: Record<string, string[]> = {
  Avatar: ['sm', 'md', 'lg'], Button: ['sm', 'md', 'lg'],
  Container: ['sm', 'md', 'lg', 'xl'], Modal: ['sm', 'md', 'lg', 'xl'],
  Nav: ['sm', 'md', 'lg'], Offcanvas: ['sm', 'md', 'lg'],
  Rating: ['sm', 'md', 'lg'], Sidebar: ['sm', 'md', 'lg'],
  ThemeSwitcher: ['sm', 'md', 'lg'], ToggleGroup: ['sm', 'md'],
  TokenSelect: ['sm', 'md', 'lg'],
};
const SUPPORTS_STATUS = new Set(['Alert', 'Badge', 'Button', 'Input', 'Toast']);
const INTERACTIVE_STATUSES = new Set(['default', 'hover', 'active', 'focus', 'disabled', 'loading']);
// Manifest variant names that are not valid values of the real variant prop.
const VARIANT_VALUES: Record<string, string[]> = {
  Chart: ['primary', 'secondary', 'success', 'danger', 'warning'],
  Progress: ['primary', 'success', 'warning'],
  ThemeSwitcher: ['dropdown', 'pills', 'compact', 'floating'],
  Toast: ['info', 'success', 'warning', 'danger', 'action-undo'],
  TokenSelect: ['outlined', 'filled', 'subtle'],
};
const GENERIC_TYPES = new Set(['default-type', 'outlined-type']);
const NO_STYLE = new Set([
  'Accordion', 'Avatar', 'BottomNav', 'Breadcrumb', 'Calendar', 'Combobox',
  'CommandPalette', 'DatePicker', 'DropdownMenu', 'Modal', 'Pagination',
  'Progress', 'RadioGroup', 'Rating', 'Select', 'Separator', 'Sheet',
  'Skeleton', 'Slider', 'Stepper', 'Switch', 'ToggleGroup', 'TokenSelect',
  'Tooltip', 'Tree',
]);
const NO_CHILDREN = new Set([
  'Accordion', 'Avatar', 'BottomNav', 'Breadcrumb', 'Calendar', 'Chart', 'Checkbox',
  'Combobox', 'CommandPalette', 'DatePicker', 'DropdownMenu', 'Input',
  'Pagination', 'Progress', 'RadioGroup', 'Rating', 'Select', 'Separator',
  'Skeleton', 'Slider', 'Stepper', 'Switch', 'Textarea', 'ToggleGroup',
  'ThemeSwitcher', 'TokenSelect', 'Tree',
]);
// File name is not always the exported component name.
const EXPORT_NAME: Record<string, string> = { Radio: 'RadioGroup' };

function renderNode(node: CompositionNode, manifest: AtomManifest, depth: number, used: Map<string, string>): string[] {
  const fileName = componentName(node.component, manifest);
  const name = EXPORT_NAME[fileName] ?? fileName;
  used.set(name, fileName);
  const indent = '  '.repeat(depth);
  const attrs: string[] = [];
  const text = typeof node.props?.children === 'string' ? node.props.children : null;
  for (const [key, value] of Object.entries(node.props ?? {})) {
    if (key === 'children') continue;
    if (key === 'componentType' && !SUPPORTS_COMPONENT_TYPE.has(name)) continue;
    if (key === 'type') {
      // Plan "type" is the design type; it maps to componentType where the
      // component has one, and is dropped otherwise (never emit type=,
      // which collides with the HTML type attribute on Button/Input).
      if (SUPPORTS_COMPONENT_TYPE.has(name) && !GENERIC_TYPES.has(String(value))
        && node.props?.componentType === undefined) {
        attrs.push(`componentType="${escapeJsxAttr(String(value))}"`);
      }
      continue;
    }
    if (key === 'options') {
      // Plan spelling "ko:한국어, ja:일본어" -> React options array.
      // Validation already rejected malformed values; unparseable here
      // (hand-built plan) falls back to the empty default below.
      const parsed = parsePlanOptions(value);
      if (parsed.options) {
        const items = parsed.options
          .map((o) => `{ value: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)} }`)
          .join(', ');
        attrs.push(`options={[${items}]}`);
      }
      continue;
    }
    if (key === 'inputType') {
      // Plan spelling for the HTML type (plan `type` is the design type);
      // only Input takes it, and validation already restricted the value.
      if (name === 'Input') attrs.push(`type="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'buttonType') {
      // Same plan spelling for Button's HTML type; Button defaults to
      // type="button", so submit must be stated explicitly in the plan.
      if (name === 'Button') attrs.push(`type="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'size' && !SUPPORTS_SIZE[name]?.includes(String(value))) continue;
    if (key === 'status' && !(SUPPORTS_STATUS.has(name) && INTERACTIVE_STATUSES.has(String(value)))) continue;
    if (key === 'variable' && !SUPPORTS_VARIABLE.has(name)) continue;
    if (key === 'variant' && !SUPPORTS_VARIANT.has(name)) {
      if (SUPPORTS_VARIABLE.has(name) && node.props?.variable === undefined) {
        attrs.push(`variable="${escapeJsxAttr(String(value))}"`);
      }
      continue;
    }
    if (key === 'variant' && VARIANT_VALUES[name] && !VARIANT_VALUES[name].includes(String(value))) continue;
    attrs.push(typeof value === 'string' ? `${key}="${escapeJsxAttr(value)}"` : `${key}={${JSON.stringify(value)}}`);
  }
  // Required-prop defaults / children mapping so output compiles as-is.
  if (name === 'Accordion') {
    attrs.push(`items={[{ id: 'item-1', title: ${JSON.stringify(text ?? '항목')}, content: '' }]}`);
  }
  if (name === 'Chart') attrs.push('data={[]}');
  if ((name === 'Combobox' || name === 'RadioGroup' || name === 'ToggleGroup' || name === 'TokenSelect')
    && !attrs.some((a) => a.startsWith('options='))) {
    attrs.push('options={[]}');
  }
  if (name === 'CommandPalette') attrs.push('items={[]}');
  if (name === 'DropdownMenu') attrs.push(`trigger={${JSON.stringify(text ?? '메뉴')}}`, 'items={[]}');
  // Dialogs are uncontrolled with a built-in trigger: isOpen={false} with a
  // no-op onClose generated a screen whose dialog could never open.
  if ((name === 'Modal' || name === 'Offcanvas')
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push('trigger="열기"');
  if (name === 'Tooltip') attrs.push(`content={${JSON.stringify(text ?? '')}}`);
  if (name === 'Tree') attrs.push('data={[]}');
  if (name === 'Select' && !attrs.some((a) => a.startsWith('options='))) attrs.push('options={[]}');
  if (name === 'Progress') attrs.push('value={0}');
  // Start closed (not covering the form) but openable via its trigger.
  if (name === 'Sheet'
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push('trigger="열기"');
  const hasAttr = (attr: string) => attrs.some((a) => a.startsWith(`${attr}=`));
  if (name === 'Avatar' && text && !hasAttr('fallback')) attrs.push(`fallback="${escapeJsxAttr(text)}"`);
  // Form controls take their accessible name from label/aria-label, not
  // children: a plan that puts the field name in children (the only text
  // slot plans had) must not generate an unlabeled blank control.
  if (['Input', 'Textarea', 'Select', 'Combobox', 'DatePicker', 'TokenSelect', 'Rating', 'Checkbox', 'Switch', 'Slider', 'ToggleGroup'].includes(name)
    && text && !hasAttr('label') && !hasAttr('aria-label')) {
    attrs.push(`label="${escapeJsxAttr(text)}"`);
  }
  if (name === 'RadioGroup' && text && !hasAttr('aria-label')) {
    attrs.push(`aria-label="${escapeJsxAttr(text)}"`);
  }
  if (name === 'Progress' && text && !hasAttr('aria-label')) {
    attrs.push(`aria-label="${escapeJsxAttr(text)}"`);
  }
  if (name === 'Separator') {
    const v = node.props?.variant;
    if (v === 'horizontal' || v === 'vertical') attrs.push(`orientation="${v}"`);
  }
  if (name === 'Breadcrumb') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label) => `{ label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  if (name === 'Stepper') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    attrs.push(`steps={[${labels.map((l) => JSON.stringify(l)).join(', ')}]}`, 'current={0}');
  }
  if (name === 'Pagination') attrs.push('defaultPage={1}', 'totalPages={5}');
  if (name === 'BottomNav') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label, i) => `{ id: 'item-${i}', label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  const styleEntries = NO_STYLE.has(name) ? [] : Object.entries(node.layout ?? {})
    .filter(([key]) => key in LAYOUT_STYLE)
    .map(([key, token]) => `${LAYOUT_STYLE[key]}: 'var(${token})'`);
  if (styleEntries.length > 0) attrs.push(`style={{ ${styleEntries.join(', ')} }}`);
  const attrText = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  const NEEDS_CHILDREN = new Set(['Modal', 'Offcanvas', 'Sheet', 'Tooltip']);
  const showText = text && !NO_CHILDREN.has(name) ? text
    : NEEDS_CHILDREN.has(name) && childNodes.length === 0 ? (text ?? '내용') : null;
  if (childNodes.length === 0) {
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

/**
 * Component ids the plan uses that are registered but not installed in
 * this project (manifest `installed: false`, e.g. after a minimal-preset
 * init). Generated imports of these fail to compile until added, so the
 * codegen header and CLI must name the exact `add` command instead of
 * leaving the user with a module-not-found error.
 */
export function missingInstalledComponents(plan: CompositionPlan, manifest: AtomManifest): string[] {
  const used = new Set<string>();
  const walk = (node: CompositionNode) => {
    used.add(node.component);
    for (const child of node.children ?? []) walk(child);
    for (const slotNodes of Object.values(node.slots ?? {})) for (const child of slotNodes) walk(child);
  };
  walk(plan.root);
  return [...used]
    .filter((id) => manifest.components.find((c) => c.id === id)?.installed === false)
    .sort();
}

export type AtAliasStatus = 'ok' | 'missing' | 'wrong-target';

/** Exact tsconfig fragment that makes the generated `@/components/ui/*` imports resolve. */
export const AT_ALIAS_FIX = '"compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] } }';

function normalizeConfigPath(value: string): string {
  const segments: string[] = [];
  for (const segment of value.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '*') continue;
    if (segment === '..') segments.pop();
    else segments.push(segment);
  }
  return segments.join('/');
}

/**
 * Whether a tsconfig/jsconfig maps `@/*` to the project root, which is
 * where init installs `components/ui`. A fresh init creates no tsconfig,
 * and the common Next.js `src/` layout maps `@/*` to `./src/*`; in both
 * cases the generated imports fail with TS2307 and no hint why, so the
 * CLI must check before emitting code that cannot compile as-is.
 */
export function atAliasStatus(configText: string | null | undefined): AtAliasStatus {
  if (!configText) return 'missing';
  let parsed: { compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } } | null = null;
  try {
    // tsconfig is JSONC: strip comments and trailing commas before parsing.
    const json = configText
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1')
      .replace(/,\s*([}\]])/g, '$1');
    parsed = JSON.parse(json);
  } catch { /* fall through to the regex probe below */ }
  let targets = parsed?.compilerOptions?.paths?.['@/*'];
  let baseUrl = parsed?.compilerOptions?.baseUrl ?? '.';
  if (!targets) {
    const match = configText.match(/"@\/\*"\s*:\s*\[\s*"([^"]+)"/);
    if (!match) return 'missing';
    targets = [match[1]];
    baseUrl = configText.match(/"baseUrl"\s*:\s*"([^"]+)"/)?.[1] ?? '.';
  }
  const resolvesToRoot = targets.some(
    (target) => normalizeConfigPath(`${baseUrl}/${target}`) === '',
  );
  return resolvesToRoot ? 'ok' : 'wrong-target';
}

/** Emits a self-contained React component module from a validated plan. */
export function planToReactCode(
  plan: CompositionPlan,
  manifest: AtomManifest,
  options?: { aliasStatus?: AtAliasStatus },
): string {
  const used = new Map<string, string>();
  const body = renderNode(plan.root, manifest, 2, used);
  const imports = [...used.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([name, fileName]) => `import { ${name} } from '@/components/ui/${fileName}';`);
  const fnName = plan.id.split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('') || 'AtomPlan';
  const missing = missingInstalledComponents(plan, manifest);
  return [
    `// Generated by \`atomsystem plan --code\` from plan "${plan.id}" (manifest ${manifest.contentHash.slice(0, 12)}).`,
    '// Only registered components/props/tokens; edit the plan, not this file.',
    ...(missing.length > 0
      ? [`// ⚠️ Not installed yet: ${missing.join(', ')} — run: npx atomsystem add ${missing.join(' ')}`]
      : []),
    ...(options?.aliasStatus && options.aliasStatus !== 'ok'
      ? [`// ⚠️ The '@/components/ui/*' imports below need a tsconfig path alias mapping @ to the project root (components install at components/ui): ${AT_ALIAS_FIX}`]
      : []),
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
