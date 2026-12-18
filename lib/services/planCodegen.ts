// Plan -> React code generation.
//
// A validated composition plan (the same structure the Figma plugin
// assembles) is emitted as React JSX that imports only registered
// components and binds layout spacing/background to token CSS variables.
// No raw colors/spacing can appear: validation already refused them, and
// this generator only writes var(--atom-*) references from the plan.

import type { CompositionNode, CompositionPlan } from '../../packages/figma-plugin/src/compositionPlan';
import {
  parsePlanChartData,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  type PlanTabLabel,
  type PlanTreeNode,
} from '../../packages/figma-plugin/src/planOptions';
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

// The plan id is free-form text (validation accepts any non-empty
// string) and lands in the generated-file header comment: a newline
// would inject lines into the React file and "-->" would break out of
// the HTML/Vue comment into live markup. JSON quoting escapes control
// characters and quotes; collapsing "--" runs and escaping "<" keeps
// the id inside the comment. Normal ids render unchanged ("login-demo").
function planIdForComment(id: string): string {
  return JSON.stringify(id.replace(/-{2,}/g, '-').replace(/[\u2028\u2029]/g, ' '))
    .replace(/</g, '\\u003c');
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
  Container: ['sm', 'md', 'lg', 'xl', '2xl', 'full'], Modal: ['sm', 'md', 'lg', 'xl', '2xl'],
  Nav: ['sm', 'md', 'lg'], Offcanvas: ['sm', 'md', 'lg', 'full'],
  Rating: ['sm', 'md', 'lg'], Sidebar: ['sm', 'md', 'lg'],
  ThemeSwitcher: ['sm', 'md', 'lg'], ToggleGroup: ['sm', 'md'],
  TokenSelect: ['sm', 'md', 'lg'],
};
const SUPPORTS_STATUS = new Set(['Alert', 'Badge', 'Button', 'Input', 'Toast']);
const INTERACTIVE_STATUSES = new Set(['default', 'hover', 'active', 'focus', 'disabled', 'loading']);
// Manifest variant names that are not valid values of the real variant prop.
const VARIANT_VALUES: Record<string, string[]> = {
  Chart: ['primary', 'secondary', 'success', 'danger', 'warning'],
  Progress: ['primary', 'success'],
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
          .map((o) => `{ value: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)}${o.disabled ? ', disabled: true' : ''} }`)
          .join(', ');
        attrs.push(`options={[${items}]}`);
      }
      continue;
    }
    if (key === 'items' && ['Accordion', 'DropdownMenu', 'CommandPalette', 'BottomNav', 'Breadcrumb'].includes(name)) {
      // Same scalar spelling as options: Accordion "제목:내용, …",
      // DropdownMenu/CommandPalette/BottomNav "edit:수정, …" (id:label),
      // Breadcrumb "홈:/, 프로필" (label:href, bare = current page).
      const parsed = parsePlanOptions(value, 'items', undefined, { allowHref: name === 'BottomNav' || name === 'DropdownMenu' });
      if (parsed.options) {
        const items = parsed.options.map((o, i) => name === 'Accordion'
          ? `{ id: 'item-${i + 1}', title: ${JSON.stringify(o.value)}, content: ${JSON.stringify(o.label === o.value ? '' : o.label)}${o.disabled ? ', disabled: true' : ''} }`
          : name === 'Breadcrumb'
            ? (o.label === o.value
              ? `{ label: ${JSON.stringify(o.value)} }`
              : `{ label: ${JSON.stringify(o.value)}, href: ${JSON.stringify(o.label)} }`)
            : `{ id: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)}${o.href ? `, href: ${JSON.stringify(o.href)}` : ''}${o.disabled ? ', disabled: true' : ''} }`).join(', ');
        attrs.push(`items={[${items}]}`);
      }
      continue;
    }
    if (key === 'data' && name === 'Chart') {
      const parsed = parsePlanChartData(value);
      if (parsed.points) {
        const points = parsed.points
          .map((p) => `{ label: ${JSON.stringify(p.label)}, value: ${p.value} }`)
          .join(', ');
        attrs.push(`data={[${points}]}`);
      }
      continue;
    }
    if (key === 'data' && name === 'Tree') {
      const parsed = parsePlanTreeData(value);
      if (parsed.nodes) {
        const renderTreeNode = (n: PlanTreeNode): string => n.children
          ? `{ id: ${JSON.stringify(n.id)}, label: ${JSON.stringify(n.label)}, children: [${n.children.map(renderTreeNode).join(', ')}] }`
          : `{ id: ${JSON.stringify(n.id)}, label: ${JSON.stringify(n.label)} }`;
        attrs.push(`data={[${parsed.nodes.map(renderTreeNode).join(', ')}]}`);
      }
      continue;
    }
    if (name === 'Table' && ['columns', 'rows', 'caption', 'emptyText'].includes(key)) {
      // Table scalar spelling, rendered as structure below — the real
      // Table component takes none of these as props. Scoped to Table:
      // textarea rows is a real prop and must reach the generated code.
      continue;
    }
    if (key === 'chartType') {
      if (name === 'Chart') attrs.push(`type="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'presence') {
      // Plan spelling for Avatar status (plan `status` is interaction).
      if (name === 'Avatar') attrs.push(`status="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'mode') {
      // Plan spelling for Accordion type single|multiple.
      if (name === 'Accordion') attrs.push(`type="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'openIds') {
      if (name === 'Accordion') {
        const ids = String(value).split(',').map((s) => s.trim()).filter(Boolean);
        attrs.push(`defaultOpenIds={[${ids.map((id) => JSON.stringify(id)).join(', ')}]}`);
      }
      continue;
    }
    if (key === 'defaultExpandedIds') {
      if (name === 'Tree') {
        const ids = String(value).split(',').map((s) => s.trim()).filter(Boolean);
        attrs.push(`defaultExpandedIds={[${ids.map((id) => JSON.stringify(id)).join(', ')}]}`);
      }
      continue;
    }
    if (key === 'active') {
      // Uncontrolled generated screens: active is the starting item.
      if (name === 'BottomNav') attrs.push(`defaultValue="${escapeJsxAttr(String(value))}"`);
      continue;
    }
    if (key === 'selected' || ((key === 'min' || key === 'max') && name === 'Calendar')) {
      if (name === 'Calendar') {
        const prop = key === 'selected' ? 'defaultSelected' : key;
        attrs.push(`${prop}={new Date(${JSON.stringify(`${String(value)}T00:00:00`)})}`);
      }
      continue;
    }
    if (key === 'disabledDates') {
      if (name === 'Calendar') {
        const dates = String(value).split(',').map((d) => d.trim()).filter(Boolean);
        attrs.push(
          `disabledDates={[${dates.map((d) => `new Date(${JSON.stringify(`${d}T00:00:00`)})`).join(', ')}]}`,
        );
      }
      continue;
    }
    if (key === 'currentPage') {
      // Generated screens are uncontrolled: currentPage is the page the
      // pagination starts on, not a controlled prop needing onPageChange.
      if (name === 'Pagination') attrs.push(`defaultPage={${JSON.stringify(value)}}`);
      continue;
    }
    if (key === 'pageHrefTemplate') {
      // Plan spelling for Pagination getPageHref: "/posts?page={page}"
      // becomes a function returning a template literal. Escape the
      // literal's metacharacters first (backslash, backtick, ${), then
      // turn each {page} placeholder into ${page}.
      if (name === 'Pagination' && typeof value === 'string') {
        const literal = value
          .replace(/\\/g, '\\\\')
          .replace(/`/g, '\\`')
          .replace(/\$\{/g, '\\${')
          .split('{page}').join('${page}');
        attrs.push(`getPageHref={(page) => \`${literal}\`}`);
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
  if (name === 'Accordion' && !attrs.some((a) => a.startsWith('items='))) {
    attrs.push(`items={[{ id: 'item-1', title: ${JSON.stringify(text ?? '항목')}, content: '' }]}`);
  }
  if (name === 'Chart' && !attrs.some((a) => a.startsWith('data='))) attrs.push('data={[]}');
  if ((name === 'Combobox' || name === 'RadioGroup' || name === 'ToggleGroup' || name === 'TokenSelect')
    && !attrs.some((a) => a.startsWith('options='))) {
    attrs.push('options={[]}');
  }
  if (name === 'CommandPalette' && !attrs.some((a) => a.startsWith('items='))) attrs.push('items={[]}');
  if (name === 'DropdownMenu') {
    if (!attrs.some((a) => a.startsWith('trigger='))) attrs.push(`trigger={${JSON.stringify(text ?? '메뉴')}}`);
    if (!attrs.some((a) => a.startsWith('items='))) attrs.push('items={[]}');
  }
  // Dialogs are uncontrolled with a built-in trigger: isOpen={false} with a
  // no-op onClose generated a screen whose dialog could never open.
  if ((name === 'Modal' || name === 'Offcanvas')
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push('trigger="열기"');
  if (name === 'Tooltip' && !attrs.some((a) => a.startsWith('content='))) {
    attrs.push(`content={${JSON.stringify(text ?? '')}}`);
  }
  if (name === 'Tree' && !attrs.some((a) => a.startsWith('data='))) attrs.push('data={[]}');
  if (name === 'Select' && !attrs.some((a) => a.startsWith('options='))) attrs.push('options={[]}');
  if (name === 'Progress' && !attrs.some((a) => a.startsWith('value=') || a.startsWith('indeterminate='))) {
    attrs.push('value={0}');
  }
  // Start closed (not covering the form) but openable via its trigger.
  if (name === 'Sheet'
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push('trigger="열기"');
  const hasAttr = (attr: string) => attrs.some((a) => a.startsWith(`${attr}=`));
  if (name === 'Avatar' && text && !hasAttr('fallback')) attrs.push(`fallback="${escapeJsxAttr(text)}"`);
  // Form controls take their accessible name from label/aria-label, not
  // children: a plan that puts the field name in children (the only text
  // slot plans had) must not generate an unlabeled blank control.
  if (['Input', 'Textarea', 'Select', 'Combobox', 'DatePicker', 'TokenSelect', 'Rating', 'Checkbox', 'Switch', 'Slider'].includes(name)
    && text && !hasAttr('label') && !hasAttr('aria-label')) {
    attrs.push(`label="${escapeJsxAttr(text)}"`);
  }
  if (name === 'Progress' && text && !hasAttr('aria-label')) {
    attrs.push(`aria-label="${escapeJsxAttr(text)}"`);
  }
  if (name === 'Separator' && !hasAttr('orientation')) {
    const v = node.props?.variant;
    if (v === 'horizontal' || v === 'vertical') attrs.push(`orientation="${v}"`);
  }
  // Registered variant "circle" is not a real Skeleton prop; the boolean
  // circle prop is. Map it so older plans keep their round skeleton.
  if (name === 'Skeleton' && node.props?.variant === 'circle' && !hasAttr('circle')) {
    attrs.push('circle={true}');
  }
  if (name === 'Breadcrumb' && !hasAttr('items')) {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label) => `{ label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  if (name === 'Stepper') {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    attrs.push(`steps={[${labels.map((l) => JSON.stringify(l)).join(', ')}]}`);
    if (!attrs.some((a) => a.startsWith('current='))) attrs.push('current={0}');
  }
  if (name === 'Pagination') {
    if (!attrs.some((a) => a.startsWith('defaultPage='))) attrs.push('defaultPage={1}');
    if (!attrs.some((a) => a.startsWith('totalPages='))) attrs.push('totalPages={5}');
  }
  if (name === 'BottomNav' && !hasAttr('items')) {
    const labels = (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
    const items = labels.map((label, i) => `{ id: 'item-${i}', label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  const styleEntries = NO_STYLE.has(name) ? [] : Object.entries(node.layout ?? {})
    .filter(([key]) => key in LAYOUT_STYLE)
    .map(([key, token]) => `${LAYOUT_STYLE[key]}: 'var(${token})'`);
  if (styleEntries.length > 0) attrs.push(`style={{ ${styleEntries.join(', ')} }}`);
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  if (name === 'Tabs' && text && childNodes.length === 0) {
    // Plan spelling (templates): children "전체 / 진행 중 / 완료" is the
    // tab label list. Emitting it as text produced a Tabs with no tabs.
    const tabs: PlanTabLabel[] = parsePlanTabLabels(text).tabs
      ?? text.split('/').map((t) => t.trim()).filter(Boolean).map((label) => ({ label }));
    if (tabs.length > 0) {
      used.set('TabsList', 'Tabs');
      used.set('TabsTrigger', 'Tabs');
      // Plan defaultValue names the tab label; the generated trigger
      // values are tab-N, so map the label to its value (validation
      // already refused absent/disabled labels).
      const named = typeof node.props?.defaultValue === 'string'
        ? tabs.findIndex((t) => t.label === node.props!.defaultValue && !t.disabled)
        : -1;
      const restAttrs = attrs.filter((a) => !a.startsWith('defaultValue='));
      const attrText = restAttrs.length > 0 ? ` ${restAttrs.join(' ')}` : '';
      // Open on the first selectable tab: defaultValue naming a disabled
      // tab would show its panel behind a trigger nobody can press.
      const firstEnabled = tabs.findIndex((t) => !t.disabled);
      const openIndex = named >= 0 ? named : firstEnabled >= 0 ? firstEnabled : 0;
      return [
        `${indent}<Tabs${attrText} defaultValue="tab-${openIndex + 1}">`,
        `${indent}  <TabsList>`,
        ...tabs.map((tab, i) => `${indent}    <TabsTrigger value="tab-${i + 1}"${tab.disabled ? ' disabled' : ''}>${escapeJsxText(tab.label)}</TabsTrigger>`),
        `${indent}  </TabsList>`,
        `${indent}</Tabs>`,
      ];
    }
  }
  if (name === 'Table' && childNodes.length === 0) {
    // Plan spelling: columns "이름, 상태", rows "홍길동, 활성; …".
    // Emitting children text produced <Table>Table</Table> — bare text
    // inside <table>, which browsers foster-parent out of the table.
    // The text names the scroll region instead.
    const parsed = parsePlanTable(node.props?.columns, node.props?.rows);
    const table = parsed.table ?? { columns: null, rows: null };
    const caption = typeof node.props?.caption === 'string' ? node.props.caption : null;
    const emptyText = typeof node.props?.emptyText === 'string' ? node.props.emptyText : null;
    if (text && !caption && !attrs.some((a) => a.startsWith('regionLabel='))) {
      attrs.push(`regionLabel="${escapeJsxAttr(text)}"`);
    }
    const attrText = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    if (!table.columns && !table.rows && !caption && !emptyText) {
      return [`${indent}<Table${attrText} />`];
    }
    // Register imports in name order so the import line stays sorted.
    if (table.rows || emptyText) used.set('TableBody', 'Table');
    if (caption) used.set('TableCaption', 'Table');
    if (table.rows || emptyText) used.set('TableCell', 'Table');
    if (table.columns) used.set('TableHead', 'Table');
    if (table.columns) used.set('TableHeader', 'Table');
    used.set('TableRow', 'Table');
    const lines = [`${indent}<Table${attrText}>`];
    if (caption) {
      used.set('TableCaption', 'Table');
      lines.push(`${indent}  <TableCaption>${escapeJsxText(caption)}</TableCaption>`);
    }
    if (table.columns) {
      used.set('TableHeader', 'Table');
      used.set('TableRow', 'Table');
      used.set('TableHead', 'Table');
      lines.push(
        `${indent}  <TableHeader>`,
        `${indent}    <TableRow>`,
        ...table.columns.map((c) => `${indent}      <TableHead${c.sortable ? ' sortable' : ''}${c.sortDirection ? ` sortDirection="${c.sortDirection}"` : ''}>${escapeJsxText(c.label)}</TableHead>`),
        `${indent}    </TableRow>`,
        `${indent}  </TableHeader>`,
      );
    }
    if (table.rows || emptyText) {
      used.set('TableBody', 'Table');
      used.set('TableRow', 'Table');
      used.set('TableCell', 'Table');
      lines.push(`${indent}  <TableBody>`);
      if (table.rows) {
        for (const row of table.rows) {
          lines.push(
            `${indent}    <TableRow>`,
            ...row.map((cell) => `${indent}      <TableCell>${escapeJsxText(cell)}</TableCell>`),
            `${indent}    </TableRow>`,
          );
        }
      } else if (emptyText) {
        lines.push(
          `${indent}    <TableRow>`,
          `${indent}      <TableCell colSpan={${table.columns?.length ?? 1}}>${escapeJsxText(emptyText)}</TableCell>`,
          `${indent}    </TableRow>`,
        );
      }
      lines.push(`${indent}  </TableBody>`);
    }
    lines.push(`${indent}</Table>`);
    return lines;
  }
  const attrText = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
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
  const byFile = new Map<string, string[]>();
  for (const [name, fileName] of used) {
    byFile.set(fileName, [...(byFile.get(fileName) ?? []), name]);
  }
  const imports = [...byFile.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([fileName, names]) => `import { ${names.join(', ')} } from '@/components/ui/${fileName}';`);
  const fnBase = plan.id.split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
  // A date-like id ("2026-login") would emit `export function 2026Login`,
  // which does not compile; prefix digit-leading names.
  const fnName = !fnBase ? 'AtomPlan' : /^[A-Za-z_$]/.test(fnBase) ? fnBase : `Plan${fnBase}`;
  const missing = missingInstalledComponents(plan, manifest);
  return [
    `// Generated by \`atomsystem plan --code\` from plan ${planIdForComment(plan.id)} (manifest ${manifest.contentHash.slice(0, 12)}).`,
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

// --- HTML / Vue code generation (Phase 3) ---------------------------------
//
// The same validated plan emitted as pure semantic HTML using `.atom-*`
// classes (styled by css/atom-ui.css + token variables), or as a Vue 3
// single-file component wrapping that markup. No raw colors/spacing can
// appear: layout binds only to var(--atom-*) token references, exactly
// like the React emitter, and every node carries data-atom-component so
// the screen-element -> registered-component mapping stays auditable.

export type PlanCodeFormat = 'react' | 'html' | 'vue';
export const PLAN_CODE_FORMATS: PlanCodeFormat[] = ['react', 'html', 'vue'];

const HTML_ELEMENT: Record<string, string> = {
  button: 'button', badge: 'span', avatar: 'span', separator: 'hr',
  breadcrumb: 'nav', 'bottom-nav': 'nav', pagination: 'nav', navbar: 'header',
  sidebar: 'aside', table: 'table', alert: 'div', toast: 'div',
  modal: 'section', sheet: 'section', offcanvas: 'section',
  container: 'section', card: 'section', layout: 'div', nav: 'nav',
  tabs: 'div', stepper: 'ol', progress: 'div', skeleton: 'div',
  tooltip: 'span', chart: 'figure', calendar: 'div', tree: 'ul',
  'command-palette': 'div', 'theme-switcher': 'div',
};
// Real atom-ui.css class aliases where the shipped class differs from id.
const HTML_CLASS_ALIAS: Record<string, string> = { button: 'atom-btn' };
const HTML_FORM_CONTROLS = new Set([
  'input', 'textarea', 'select', 'combobox', 'date-picker', 'token-select',
  'checkbox', 'switch', 'slider', 'rating', 'radio', 'toggle-group',
]);
const HTML_NO_TEXT = new Set([
  'input', 'textarea', 'select', 'combobox', 'date-picker', 'token-select',
  'checkbox', 'switch', 'slider', 'rating', 'radio', 'toggle-group',
  'separator', 'skeleton', 'calendar', 'chart', 'tree', 'command-palette',
  'theme-switcher', 'progress', 'avatar', 'tabs', 'breadcrumb', 'stepper',
  'bottom-nav', 'pagination', 'accordion', 'dropdown-menu',
]);
const SAFE_CLASS_VALUE = /^[a-z0-9][a-z0-9-]*$/i;

interface HtmlContext { fieldSeq: number }

function htmlClasses(node: CompositionNode): string {
  const classes = [`atom-${node.component}`];
  const alias = HTML_CLASS_ALIAS[node.component];
  if (alias) classes.push(alias);
  for (const key of ['variant', 'variable', 'componentType', 'type', 'size', 'status']) {
    const value = node.props?.[key];
    if (typeof value === 'string' && SAFE_CLASS_VALUE.test(value)) {
      const cls = `atom-${node.component}--${value}`;
      if (!classes.includes(cls)) classes.push(cls);
    }
  }
  return classes.join(' ');
}

function htmlLayoutStyle(node: CompositionNode): string | null {
  const entries: string[] = [];
  const layout = node.layout ?? {};
  const cssProp: Record<string, string> = {
    gapToken: 'gap', paddingToken: 'padding',
    backgroundToken: 'background', radiusToken: 'border-radius',
  };
  for (const [key, prop] of Object.entries(cssProp)) {
    const token = layout[key];
    if (typeof token === 'string') entries.push(`${prop}: var(${token})`);
  }
  if (layout.direction === 'vertical' || layout.direction === 'horizontal') {
    entries.push('display: flex', `flex-direction: ${layout.direction === 'vertical' ? 'column' : 'row'}`);
  }
  const alignMap: Record<string, string> = {
    start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch',
    between: 'space-between', around: 'space-around',
  };
  if (typeof layout.align === 'string' && alignMap[layout.align]) {
    entries.push(`align-items: ${alignMap[layout.align]}`);
  }
  if (typeof layout.justify === 'string' && alignMap[layout.justify]) {
    entries.push(`justify-content: ${alignMap[layout.justify]}`);
  }
  return entries.length > 0 ? entries.join('; ') : null;
}

function splitLabels(text: string | null): string[] {
  return (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
}

function renderHtmlNode(
  node: CompositionNode, depth: number, ctx: HtmlContext,
): string[] {
  const indent = '  '.repeat(depth);
  const id = node.component;
  const props = node.props ?? {};
  const text = typeof props.children === 'string' ? props.children : null;
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  const attrs: string[] = [
    `class="${htmlClasses(node)}"`,
    `data-atom-component="${escapeJsxAttr(id)}"`,
  ];
  const style = htmlLayoutStyle(node);
  if (style) attrs.push(`style="${escapeJsxAttr(style)}"`);
  // Descriptive aria references survive into static markup: a Calendar
  // pointing at the booking-rules text beside it, a Tree named by the
  // heading above it. Form controls merge the external describedby with
  // their helper/error message id in controlAttrs instead, so the base
  // attrs carry it only for non-form roots (no duplicate attribute).
  if (typeof props['aria-labelledby'] === 'string') {
    attrs.push(`aria-labelledby="${escapeJsxAttr(props['aria-labelledby'])}"`);
  }
  if (typeof props['aria-describedby'] === 'string' && !HTML_FORM_CONTROLS.has(id)) {
    attrs.push(`aria-describedby="${escapeJsxAttr(props['aria-describedby'])}"`);
  }
  // Subtree language/direction survive into static markup the same way:
  // lang="ja" on a Japanese Calendar inside a Korean page.
  if (typeof props.lang === 'string') {
    attrs.push(`lang="${escapeJsxAttr(props.lang)}"`);
  }
  if (typeof props.dir === 'string') {
    attrs.push(`dir="${escapeJsxAttr(props.dir)}"`);
  }
  // Mounted-but-hidden / inert subtree state survives into static
  // markup as the native boolean attributes.
  if (props.hidden === true) attrs.push('hidden');
  if (props.inert === true) attrs.push('inert');
  // Group controls anchor by plan id (external label / error-summary
  // link); single controls get their id from fieldId wiring below.
  if ((id === 'radio' || id === 'toggle-group' || id === 'rating')
    && typeof props.id === 'string') {
    attrs.push(`id="${escapeJsxAttr(props.id)}"`);
  }
  // Dialog dismissal opt-outs have no static-markup behavior, but the
  // requirement must survive into the HTML for whoever wires behavior.
  if (id === 'modal' || id === 'sheet' || id === 'offcanvas' || id === 'command-palette') {
    if (props.closeOnBackdrop === false) attrs.push('data-close-on-backdrop="false"');
    if (props.closeOnEscape === false) attrs.push('data-close-on-escape="false"');
  }
  // Overlay/feedback behavior with no static-markup equivalent must still
  // survive for whoever wires behavior: tooltip side, drawer placement,
  // hidden close button, toast auto-dismiss. live is native aria-live.
  if (id === 'tooltip' && typeof props.position === 'string') {
    attrs.push(`data-position="${escapeJsxAttr(props.position)}"`);
  }
  if (id === 'offcanvas' && typeof props.placement === 'string') {
    attrs.push(`data-placement="${escapeJsxAttr(props.placement)}"`);
  }
  if ((id === 'offcanvas' || id === 'toast') && props.showCloseButton === false) {
    attrs.push('data-show-close-button="false"');
  }
  if (id === 'toast' && typeof props.duration === 'number') {
    attrs.push(`data-duration="${props.duration}"`);
  }
  if ((id === 'alert' || id === 'toast') && typeof props.live === 'string') {
    attrs.push(`aria-live="${escapeJsxAttr(props.live)}"`);
  }
  // Layout/navigation structure with no static-markup equivalent must
  // still survive for whoever wires behavior: interactive card, dropped
  // gutters/centering, vertical fluid nav, pinned borderless navbar,
  // collapsed sidebar. Landmark names are native aria-label.
  if (id === 'card' && (props.interactive === true || typeof props.href === 'string')) attrs.push('data-interactive="true"');
  // Group clear buttons have no static-markup behavior, but the
  // requirement must survive for whoever wires the filter bar.
  if ((id === 'rating' || id === 'toggle-group' || id === 'calendar') && props.clearable === true) attrs.push('data-clearable="true"');
  if (id === 'container' && props.gutters === false) attrs.push('data-gutters="false"');
  if (id === 'container' && props.center === false) attrs.push('data-center="false"');
  if (id === 'nav' && typeof props.orientation === 'string') {
    attrs.push(`data-orientation="${escapeJsxAttr(props.orientation)}"`);
  }
  if (id === 'nav' && props.fluid === true) attrs.push('data-fluid="true"');
  if (id === 'navbar' && props.sticky === true) attrs.push('data-sticky="true"');
  if (id === 'navbar' && props.bordered === false) attrs.push('data-bordered="false"');
  if (id === 'sidebar' && props.collapsed === true) attrs.push('data-collapsed="true"');
  if (id === 'sidebar') {
    // Static markup shows the current width inline (collapsed picks
    // collapsedWidth, like the React component) and keeps the other
    // state in a data attribute for whoever wires the toggle.
    const width = typeof props.width === 'string' ? props.width : null;
    const collapsedWidth = typeof props.collapsedWidth === 'string' ? props.collapsedWidth : null;
    const current = props.collapsed === true ? collapsedWidth ?? width : width ?? collapsedWidth;
    if (current) {
      const styleIndex = attrs.findIndex((a) => a.startsWith('style="'));
      if (styleIndex >= 0) {
        attrs[styleIndex] = attrs[styleIndex].replace(/"$/, `;width:${escapeJsxAttr(current)}"`);
      } else {
        attrs.push(`style="width:${escapeJsxAttr(current)}"`);
      }
    }
    if (collapsedWidth && props.collapsed !== true) {
      attrs.push(`data-collapsed-width="${escapeJsxAttr(collapsedWidth)}"`);
    }
    if (width && props.collapsed === true) {
      attrs.push(`data-width="${escapeJsxAttr(width)}"`);
    }
  }
  if ((id === 'nav' || id === 'navbar' || id === 'sidebar')
    && typeof props['aria-label'] === 'string') {
    attrs.push(`aria-label="${escapeJsxAttr(props['aria-label'])}"`);
  }
  // Display toggles with no static-markup equivalent must still survive:
  // decluttered chart, custom breadcrumb divider, token-select without
  // swatch/var-id/value decorations. A disabled chart is aria-disabled
  // (figure has no disabled attribute).
  if (id === 'chart') {
    if (props.showGrid === false) attrs.push('data-show-grid="false"');
    if (props.showPoints === false) attrs.push('data-show-points="false"');
    if (props.showLabels === false) attrs.push('data-show-labels="false"');
    if (props.showTooltip === false) attrs.push('data-show-tooltip="false"');
    if (props.disabled === true) attrs.push('aria-disabled="true"');
    // Token-variable colors have no static-markup rendering, but the
    // requirement must survive for whoever wires the chart.
    for (const [key, attr] of [['strokeColor', 'data-stroke-color'], ['fillColor', 'data-fill-color'], ['gridColor', 'data-grid-color']] as const) {
      if (typeof props[key] === 'string') attrs.push(`${attr}="${escapeJsxAttr(props[key] as string)}"`);
    }
  }
  // ThemeSwitcher initial/display state has no static-markup behavior,
  // but the requirement must survive for whoever wires behavior.
  if (id === 'theme-switcher') {
    if (typeof props.defaultThemeId === 'string') {
      attrs.push(`data-default-theme-id="${escapeJsxAttr(props.defaultThemeId)}"`);
    }
    if (typeof props.label === 'string') {
      attrs.push(`data-label="${escapeJsxAttr(props.label)}"`);
    }
    if (props.showModeBadge === false) attrs.push('data-show-mode-badge="false"');
    if (props.persistKey === false) attrs.push('data-persist-key="false"');
    else if (typeof props.persistKey === 'string') {
      attrs.push(`data-persist-key="${escapeJsxAttr(props.persistKey)}"`);
    }
  }
  if (id === 'breadcrumb' && typeof props.separator === 'string') {
    attrs.push(`data-separator="${escapeJsxAttr(props.separator)}"`);
  }
  if (id === 'token-select') {
    if (props.showColorSwatch === false) attrs.push('data-show-color-swatch="false"');
    if (props.showVarId === false) attrs.push('data-show-var-id="false"');
    if (props.showValueBadge === false) attrs.push('data-show-value-badge="false"');
  }
  const str = (key: string) => (typeof props[key] === 'string' ? props[key] as string : null);
  const label = str('label') ?? (HTML_FORM_CONTROLS.has(id) ? text : null);
  const helperText = str('helperText');
  const error = str('error');
  let fieldId: string | null = null;
  if (HTML_FORM_CONTROLS.has(id) && (label || helperText || error)) {
    ctx.fieldSeq += 1;
    fieldId = `atom-field-${ctx.fieldSeq}`;
  }
  const messageId = fieldId && (error || helperText) ? `${fieldId}-message` : null;
  const describedBy = [str('aria-describedby'), messageId].filter(Boolean).join(' ') || null;

  const controlAttrs = (): string[] => {
    const out: string[] = [];
    if (fieldId) out.push(`id="${fieldId}"`);
    if (str('name')) out.push(`name="${escapeJsxAttr(str('name')!)}"`);
    // Association with a form the control lives outside of (modal
    // footer, sticky bar) must survive into static markup or the
    // value silently never submits.
    if (str('form')) out.push(`form="${escapeJsxAttr(str('form')!)}"`);
    if (str('placeholder')) out.push(`placeholder="${escapeJsxAttr(str('placeholder')!)}"`);
    if (str('aria-label')) out.push(`aria-label="${escapeJsxAttr(str('aria-label')!)}"`);
    if (props.required === true) out.push('required', 'aria-required="true"');
    if (props.disabled === true) out.push('disabled');
    if (props.autoFocus === true && props.disabled !== true) out.push('autofocus');
    // Native readonly only works on text-like inputs/textarea; select,
    // checkbox, switch and range ignore it, so those carry aria-readonly
    // (and, unlike disabled, still submit their value).
    if (props.readOnly === true) {
      out.push(['input', 'textarea', 'date-picker', 'token-select'].includes(id)
        ? 'readonly' : 'aria-readonly="true"');
    }
    if (error) out.push('aria-invalid="true"');
    if (describedBy) out.push(`aria-describedby="${describedBy}"`);
    return out;
  };
  const wrapField = (controlLines: string[]): string[] => {
    if (!fieldId) return controlLines;
    const lines: string[] = [];
    if (label) {
      lines.push(`${indent}<label class="atom-field-label" for="${fieldId}">${escapeJsxText(label)}${props.required === true ? ' <span aria-hidden="true">*</span>' : ''}</label>`);
    }
    lines.push(...controlLines);
    if (error || helperText) {
      lines.push(`${indent}<p class="${error ? 'atom-field-error' : 'atom-field-help'}" id="${messageId}">${escapeJsxText((error ?? helperText)!)}</p>`);
    }
    return lines;
  };
  const options = () => parsePlanOptions(props.options).options ?? [];

  // Form controls: real native elements so the markup works without JS.
  if (id === 'input' || id === 'date-picker' || id === 'token-select') {
    const type = id === 'date-picker' ? 'date' : (str('inputType') ?? 'text');
    const extra = [
      ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : []),
      ...(str('min') ? [`min="${escapeJsxAttr(str('min')!)}"`] : []),
      ...(str('max') ? [`max="${escapeJsxAttr(str('max')!)}"`] : []),
      ...(typeof props.maxLength === 'number' ? [`maxlength="${props.maxLength}"`] : []),
      ...(typeof props.minLength === 'number' ? [`minlength="${props.minLength}"`] : []),
      ...(str('pattern') ? [`pattern="${escapeJsxAttr(str('pattern')!)}"`] : []),
      ...(str('accept') ? [`accept="${escapeJsxAttr(str('accept')!)}"`] : []),
      ...(props.multiple === true ? ['multiple'] : []),
      ...((id === 'input' || id === 'date-picker' || id === 'token-select') && props.clearable === true ? ['data-clearable="true"'] : []),
      ...(id === 'input' && props.passwordToggle === true ? ['data-password-toggle="true"'] : []),
      ...(str('inputMode') ? [`inputmode="${escapeJsxAttr(str('inputMode')!)}"`] : []),
      ...(str('enterKeyHint') ? [`enterkeyhint="${escapeJsxAttr(str('enterKeyHint')!)}"`] : []),
      ...(typeof props.spellCheck === 'boolean' ? [`spellcheck="${props.spellCheck}"`] : []),
      ...(str('autoCapitalize') ? [`autocapitalize="${escapeJsxAttr(str('autoCapitalize')!)}"`] : []),
      ...(str('autoCorrect') ? [`autocorrect="${escapeJsxAttr(str('autoCorrect')!)}"`] : []),
      // Numeric bounds (date-picker min/max are date strings above).
      ...(['min', 'max', 'step'] as const)
        .filter((k) => typeof props[k] === 'number')
        .map((k) => `${k}="${props[k] as number}"`),
    ];
    // The saved value of an edit form is the native value attribute.
    const valueAttr = str('defaultValue') ? [`value="${escapeJsxAttr(str('defaultValue')!)}"`] : [];
    const inputLine = `${indent}<input ${[...attrs, `type="${escapeJsxAttr(type)}"`, ...controlAttrs(), ...extra, ...valueAttr].join(' ')} />`;
    // clearable/passwordToggle must work in the emitted markup, not just
    // survive as data-* markers: generate the same trailing action
    // buttons the React Input renders, with self-contained inline
    // handlers (no external script needed). Disabled/readOnly fields
    // get no actions, matching the React component. (PR #19 review fix,
    // kept through the Sprint 2-5 merge.)
    const actionLabels = ({
      ko: { clear: '입력 지우기', show: '비밀번호 보기', hide: '비밀번호 숨기기' },
      en: { clear: 'Clear input', show: 'Show password', hide: 'Hide password' },
      ja: { clear: '入力をクリア', show: 'パスワードを表示', hide: 'パスワードを隠す' },
    } as Record<string, { clear: string; show: string; hide: string }>)[str('locale') ?? 'ko']
      ?? { clear: '입력 지우기', show: '비밀번호 보기', hide: '비밀번호 숨기기' };
    const showClear = id === 'input' && props.clearable === true
      && props.disabled !== true && props.readOnly !== true;
    const showPasswordToggle = id === 'input' && props.passwordToggle === true
      && type === 'password' && props.disabled !== true;
    if (!showClear && !showPasswordToggle) return wrapField([inputLine]);
    const clearHandler = "var i=this.closest('.atom-field-wrap').querySelector('input');"
      + "i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));i.focus()";
    const toggleHandler = "var i=this.closest('.atom-field-wrap').querySelector('input');"
      + "var show=i.type==='password';i.type=show?'text':'password';"
      + "this.setAttribute('aria-pressed',String(show));"
      + `this.setAttribute('aria-label',show?'${actionLabels.hide}':'${actionLabels.show}');`
      + "this.firstElementChild.textContent=show?'◉':'◎';i.focus()";
    return wrapField([
      `${indent}<div class="atom-field-wrap">`,
      `  ${inputLine}`,
      `${indent}  <div class="atom-field-actions">`,
      ...(showClear
        ? [`${indent}    <button type="button" class="atom-field-action" aria-label="${actionLabels.clear}" onclick="${escapeJsxAttr(clearHandler)}"><span aria-hidden="true">×</span></button>`]
        : []),
      ...(showPasswordToggle
        ? [`${indent}    <button type="button" class="atom-field-action" aria-label="${actionLabels.show}" aria-pressed="false"${fieldId ? ` aria-controls="${fieldId}"` : ''} onclick="${escapeJsxAttr(toggleHandler)}"><span aria-hidden="true">◎</span></button>`]
        : []),
      `${indent}  </div>`,
      `${indent}</div>`,
    ]);
  }
  if (id === 'textarea') {
    const extra = [
      ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : []),
      ...(typeof props.rows === 'number' ? [`rows="${props.rows}"`] : []),
      // No native auto-grow attribute: data-* carries the intent for
      // the wiring step, like data-clearable on input. maxRows alone
      // implies auto-resize in the component, so say so here too.
      ...(props.autoResize === true || typeof props.maxRows === 'number' ? ['data-auto-resize="true"'] : []),
      ...(typeof props.maxRows === 'number' ? [`data-max-rows="${props.maxRows}"`] : []),
      ...(props.clearable === true ? ['data-clearable="true"'] : []),
      ...(typeof props.maxLength === 'number' ? [`maxlength="${props.maxLength}"`] : []),
      ...(typeof props.minLength === 'number' ? [`minlength="${props.minLength}"`] : []),
      ...(str('inputMode') ? [`inputmode="${escapeJsxAttr(str('inputMode')!)}"`] : []),
      ...(str('enterKeyHint') ? [`enterkeyhint="${escapeJsxAttr(str('enterKeyHint')!)}"`] : []),
      ...(typeof props.spellCheck === 'boolean' ? [`spellcheck="${props.spellCheck}"`] : []),
      ...(str('autoCapitalize') ? [`autocapitalize="${escapeJsxAttr(str('autoCapitalize')!)}"`] : []),
      ...(str('autoCorrect') ? [`autocorrect="${escapeJsxAttr(str('autoCorrect')!)}"`] : []),
    ];
    return wrapField([`${indent}<textarea ${[...attrs, ...controlAttrs(), ...extra].join(' ')}>${escapeJsxText(str('defaultValue') ?? '')}</textarea>`]);
  }
  if (id === 'select' || id === 'combobox') {
    const opts = options();
    const busy = props.loading === true;
    const lines = [
      `${indent}<select ${[...attrs, ...controlAttrs(), ...(busy ? ['aria-busy="true"'] : []), ...(props.clearable === true ? ['data-clearable="true"'] : []), ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : [])].join(' ')}>`,
      ...(str('placeholder') ? [`${indent}  <option value="">${escapeJsxText(str('placeholder')!)}</option>`] : []),
      // Async states must survive into static markup: a loading select
      // says so (disabled placeholder option), an empty one shows its
      // emptyText instead of a blank dropdown.
      ...(busy
        ? [`${indent}  <option value="" disabled>${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</option>`]
        : opts.length === 0 && str('emptyText')
          ? [`${indent}  <option value="" disabled>${escapeJsxText(str('emptyText')!)}</option>`]
          : []),
      ...opts.map((o) => `${indent}  <option value="${escapeJsxAttr(o.value)}"${o.disabled ? ' disabled' : ''}${str('defaultValue') === o.value ? ' selected' : ''}>${escapeJsxText(o.label)}</option>`),
      `${indent}</select>`,
    ];
    return wrapField(lines);
  }
  if (id === 'checkbox' || id === 'switch') {
    const role = id === 'switch' ? ' role="switch"' : '';
    // Static HTML cannot set the indeterminate DOM property; carry the
    // mixed state as aria-checked plus a data hook for behavior wiring.
    const mixed = id === 'checkbox' && props.indeterminate === true
      ? ' aria-checked="mixed" data-indeterminate="true"' : '';
    const checked = props.defaultChecked === true ? ' checked' : '';
    const lines = [
      `${indent}<input ${[...attrs, 'type="checkbox"', ...controlAttrs()].join(' ')}${role}${mixed}${checked} />`,
    ];
    // Checkbox/switch label sits beside the control; wrapField's label
    // element already associates via for/id.
    return wrapField(lines);
  }
  if (id === 'slider') {
    const extra = ['min', 'max', 'step']
      .filter((k) => typeof props[k] === 'number')
      .map((k) => `${k}="${props[k] as number}"`);
    const valueAttr = typeof props.defaultValue === 'number' ? [`value="${props.defaultValue}"`] : [];
    // showValue is the *current* value: the output must follow the thumb,
    // not freeze at the starting value (PR #19 review fix, kept through
    // the Sprint 2-5 merge).
    const syncAttr = props.showValue === true
      ? [`oninput="this.nextElementSibling.textContent=this.value"`]
      : [];
    const sliderValue = props.showValue === true
      ? [`${indent}<output class="atom-slider-value"${fieldId ? ` for="${fieldId}"` : ''}>${typeof props.defaultValue === 'number' ? props.defaultValue : (typeof props.min === 'number' ? props.min : 0)}</output>`]
      : [];
    return wrapField([`${indent}<input ${[...attrs, 'type="range"', ...controlAttrs(), ...extra, ...valueAttr, ...syncAttr].join(' ')} />`, ...sliderValue]);
  }
  if (id === 'radio') {
    const name = str('name') ?? 'atom-radio';
    const lines = [
      `${indent}<fieldset ${attrs.join(' ')}${props.required === true ? ' aria-required="true"' : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...(label ? [`${indent}  <legend>${escapeJsxText(label)}</legend>`] : []),
      ...options().map((o, i) => `${indent}  <label><input type="radio" name="${escapeJsxAttr(name)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(o.value)}"${o.disabled || props.disabled === true ? ' disabled' : ''}${str('defaultValue') === o.value ? ' checked' : ''}${props.autoFocus === true && props.disabled !== true && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''} /> ${escapeJsxText(o.label)}</label>`),
      `${indent}</fieldset>`,
    ];
    return lines;
  }
  // Button-based groups submit through a hidden input in React; carry
  // name (+ form association) into static markup the same way.
  const groupHiddenInput = str('name')
    ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(String(props.defaultValue ?? ''))}" />`]
    : [];
  if (id === 'toggle-group') {
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="group"${label ? ` aria-label="${escapeJsxAttr(label)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...groupHiddenInput,
      ...options().map((o, i) => `${indent}  <button type="button" aria-pressed="${str('defaultValue') === o.value ? 'true' : 'false'}" data-value="${escapeJsxAttr(o.value)}"${o.disabled || props.disabled === true ? ' disabled' : ''}${props.autoFocus === true && props.disabled !== true && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''}>${escapeJsxText(o.label)}</button>`),
      `${indent}</div>`,
    ];
    return lines;
  }
  if (id === 'rating') {
    const max = typeof props.max === 'number' ? props.max : 5;
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="radiogroup"${label ? ` aria-label="${escapeJsxAttr(label)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...groupHiddenInput,
      ...Array.from({ length: max }, (_, i) =>
        `${indent}  <button type="button" role="radio" aria-checked="${props.defaultValue === i + 1 ? 'true' : 'false'}" aria-label="${i + 1} / ${max}"${props.disabled === true ? ' disabled' : ''}${props.autoFocus === true && props.disabled !== true && i === (typeof props.defaultValue === 'number' && props.defaultValue > 0 ? props.defaultValue - 1 : 0) ? ' autofocus' : ''}>★</button>`),
      `${indent}</div>`,
    ];
    return lines;
  }

  if (id === 'button') {
    const href = str('href');
    if (typeof href === 'string') {
      // Link CTA: an anchor with button classes. Disabled/loading drops
      // href (not navigable/focusable); _blank merges noopener noreferrer.
      const busy = props.loading === true;
      const off = props.disabled === true || busy;
      const target = str('target');
      const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
      if (target === '_blank') {
        for (const token of ['noopener', 'noreferrer']) {
          if (!relTokens.includes(token)) relTokens.push(token);
        }
      }
      const linkAttrs = off
        ? ' aria-disabled="true" tabindex="-1"'
        : ` href="${escapeJsxAttr(href)}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}`;
      const busyAttr = busy ? ' aria-busy="true"' : '';
      const iconAttr = props.isIconOnly === true ? ' data-icon-only="true"' : '';
      return [`${indent}<a ${attrs.join(' ')}${linkAttrs}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}</a>`];
    }
    const type = str('buttonType') ?? 'button';
    // Loading disables the React Button too (no double submit); static
    // markup keeps both the disabled state and aria-busy.
    const busy = props.loading === true;
    const disabled = props.disabled === true || busy ? ' disabled' : '';
    const busyAttr = busy ? ' aria-busy="true"' : '';
    const iconAttr = props.isIconOnly === true ? ' data-icon-only="true"' : '';
    const formAttr = str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : '';
    const nameAttr = str('name') ? ` name="${escapeJsxAttr(str('name')!)}"` : '';
    return [`${indent}<button ${attrs.join(' ')} type="${escapeJsxAttr(type)}"${formAttr}${nameAttr}${disabled}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}</button>`];
  }
  if (id === 'separator') {
    const sepLabel = str('label');
    if (sepLabel) {
      return [`${indent}<div class="atom-separator-with-label" data-atom-component="separator"><span>${escapeJsxText(sepLabel)}</span></div>`];
    }
    if (str('orientation') === 'vertical') {
      return [`${indent}<div class="atom-separator atom-separator-vertical" data-atom-component="separator" role="separator" aria-orientation="vertical"></div>`];
    }
    return [`${indent}<hr ${attrs.join(' ')} />`];
  }
  if (id === 'skeleton') {
    const classes = [...attrs];
    if (props.circle === true || str('variant') === 'circle') {
      classes[0] = classes[0].replace(/"$/, ' atom-skeleton-circle"');
    }
    const size = [
      ...(typeof props.width === 'number' ? [`width: ${props.width}px`] : []),
      ...(typeof props.height === 'number' ? [`height: ${props.height}px`] : []),
    ];
    const styleAttr = size.length > 0 ? ` style="${size.join('; ')}"` : '';
    return [`${indent}<div ${classes.join(' ')} aria-hidden="true"${styleAttr}></div>`];
  }
  if (id === 'avatar') {
    const inner = str('src')
      ? `<img class="atom-avatar-img" src="${escapeJsxAttr(str('src')!)}" alt="${escapeJsxAttr(str('alt') ?? '')}" />`
      : `<span class="atom-avatar-fallback">${escapeJsxText(str('fallback') ?? text ?? '')}</span>`;
    const presence = str('presence')
      ? `<span class="atom-avatar-status" data-presence="${escapeJsxAttr(str('presence')!)}" role="img" aria-label="${escapeJsxAttr(str('presence')!)}"></span>`
      : '';
    return [`${indent}<span ${attrs.join(' ')}>${inner}${presence}</span>`];
  }
  if (id === 'progress') {
    const value = typeof props.value === 'number' ? props.value : 0;
    const max = typeof props.max === 'number' && props.max > 0 ? props.max : 100;
    const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)));
    const showPct = props.showValue === true && props.indeterminate !== true;
    const aria = props.indeterminate === true
      ? 'aria-valuemin="0" aria-valuemax="100"'
      : `aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}"${showPct ? ` aria-valuetext="${pct}%"` : ''}`;
    const name = str('aria-label') ?? text;
    const track = [
      `${indent}<div ${attrs.join(' ')} role="progressbar" ${aria}${name ? ` aria-label="${escapeJsxAttr(name)}"` : ''}>`,
      `${indent}  <span class="atom-progress-bar${props.indeterminate === true ? ' atom-progress-indeterminate' : ''}"${props.indeterminate === true ? '' : ` style="width: ${pct}%"`}></span>`,
      `${indent}</div>`,
    ];
    if (!showPct) return track;
    return [
      `${indent}<div class="atom-progress-with-value" data-atom-component="progress">`,
      ...track.map((line) => `  ${line}`),
      `${indent}  <span class="atom-progress-value" aria-hidden="true">${pct}%</span>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'tabs' && childNodes.length === 0) {
    const tabs: PlanTabLabel[] = parsePlanTabLabels(text).tabs
      ?? splitLabels(text).map((label) => ({ label }));
    const firstEnabled = tabs.findIndex((t) => !t.disabled);
    const named = str('defaultValue')
      ? tabs.findIndex((t) => t.label === str('defaultValue') && !t.disabled)
      : -1;
    const openIndex = named >= 0 ? named : firstEnabled;
    return [
      `${indent}<div ${attrs.join(' ')}>`,
      `${indent}  <div role="tablist">`,
      ...tabs.map((tab, i) => `${indent}    <button type="button" role="tab" aria-selected="${i === openIndex}"${tab.disabled ? ' disabled' : ''}>${escapeJsxText(tab.label)}</button>`),
      `${indent}  </div>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'breadcrumb' || id === 'stepper' || id === 'bottom-nav') {
    const labels = splitLabels(text);
    const current = id === 'stepper' && typeof props.current === 'number' ? props.current : -1;
    const item = (l: string, i: number) => {
      const cur = i === current ? ' aria-current="step"' : '';
      return id === 'stepper'
        ? `${indent}  <li${cur}>${escapeJsxText(l)}</li>`
        : `${indent}  <li><a href="#"${cur}>${escapeJsxText(l)}</a></li>`;
    };
    const tag = id === 'stepper' ? 'ol' : 'nav';
    // Landmark names follow the plan locale like the React components
    // (components/ui/labels.ts); a bare <nav> is indistinguishable from
    // every other nav landmark on the page.
    const LANDMARK_LABELS: Record<string, Record<string, string>> = {
      breadcrumb: { ko: '탐색 경로', en: 'Breadcrumb', ja: 'パンくずリスト' },
      'bottom-nav': { ko: '하단 탐색', en: 'Bottom navigation', ja: '下部ナビゲーション' },
      stepper: { ko: '진행 단계', en: 'Progress steps', ja: '進行ステップ' },
    };
    const landmarkLabel = str('aria-label') ?? LANDMARK_LABELS[id][str('locale') ?? 'ko'] ?? LANDMARK_LABELS[id].ko;
    // Structured items carry real hrefs (breadcrumb) and the active id
    // (bottom-nav); slash children remain the label-only fallback.
    const structured = id === 'stepper' ? null : parsePlanOptions(props.items, 'items', undefined, { allowHref: id === 'bottom-nav' }).options;
    const structuredLines = structured?.map((o, i) => {
      if (id === 'breadcrumb') {
        const isLast = i === structured.length - 1;
        return o.label === o.value || isLast
          ? `${indent}    <li${isLast ? ' aria-current="page"' : ''}>${escapeJsxText(o.value)}</li>`
          : `${indent}    <li><a href="${escapeJsxAttr(o.label)}">${escapeJsxText(o.value)}</a></li>`;
      }
      const cur = str('active') === o.value ? ' aria-current="page"' : '';
      // A disabled tab is not a link: no href to follow, aria-disabled
      // carries the state (anchors have no disabled attribute).
      return o.disabled
        ? `${indent}    <li><span data-value="${escapeJsxAttr(o.value)}" aria-disabled="true">${escapeJsxText(o.label)}</span></li>`
        : `${indent}    <li><a href="${escapeJsxAttr(o.href ?? '#')}" data-value="${escapeJsxAttr(o.value)}"${cur}>${escapeJsxText(o.label)}</a></li>`;
    });
    const inner = id === 'stepper'
      ? labels.map(item)
      : [`${indent}  <ul>`, ...(structuredLines ?? labels.map((l, i) => `  ${item(l, i)}`)), `${indent}  </ul>`];
    return [`${indent}<${tag} ${attrs.join(' ')} aria-label="${escapeJsxAttr(landmarkLabel)}">`, ...inner, `${indent}</${tag}>`];
  }
  if (id === 'chart') {
    const points = parsePlanChartData(props.data).points ?? [];
    const busy = props.loading === true;
    const stateText = busy
      ? (str('loadingText') ?? '차트 불러오는 중…')
      : points.length === 0 ? str('emptyText') : null;
    return [
      `${indent}<figure ${attrs.join(' ')}${str('chartType') ? ` data-chart-type="${escapeJsxAttr(str('chartType')!)}"` : ''}${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
      ...(stateText ? [`${indent}  <p>${escapeJsxText(stateText)}</p>`] : []),
      `${indent}  <ul>`,
      ...points.map((p) => `${indent}    <li><span>${escapeJsxText(p.label)}</span> <data value="${p.value}">${p.value}</data></li>`),
      `${indent}  </ul>`,
      `${indent}</figure>`,
    ];
  }
  if (id === 'tree') {
    const nodes = parsePlanTreeData(props.data).nodes ?? [];
    const renderTree = (list: PlanTreeNode[], depth: number): string[] =>
      list.flatMap((n) => {
        const pad = '  '.repeat(depth);
        const cur = str('selectedId') === n.id ? ' aria-selected="true"' : '';
        if (!n.children) return [`${pad}<li role="treeitem"${cur}>${escapeJsxText(n.label)}</li>`];
        const expanded = (str('defaultExpandedIds') ?? '').split(',').includes(n.id);
        return [
          `${pad}<li role="treeitem"${cur} aria-expanded="${expanded}">${escapeJsxText(n.label)}`,
          `${pad}  <ul role="group">`,
          ...renderTree(n.children, depth + 2),
          `${pad}  </ul>`,
          `${pad}</li>`,
        ];
      });
    const busy = props.loading === true;
    return [
      `${indent}<ul ${attrs.join(' ')} role="tree"${busy ? ' aria-busy="true"' : ''}>`,
      ...(nodes.length === 0 && busy
        ? [`${indent}  <li role="status">${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</li>`]
        : nodes.length === 0 && str('emptyText')
          ? [`${indent}  <li role="status">${escapeJsxText(str('emptyText')!)}</li>`]
          : renderTree(nodes, depth + 1)),
      `${indent}</ul>`,
    ];
  }
  if (id === 'command-palette') {
    const items = parsePlanOptions(props.items, 'items').options ?? [];
    const busy = props.loading === true;
    return [
      `${indent}<div ${attrs.join(' ')} role="dialog" aria-label="${escapeJsxAttr(str('placeholder') ?? '명령 검색')}">`,
      `${indent}  <ul role="listbox"${busy ? ' aria-busy="true"' : ''}>`,
      ...(busy
        ? [`${indent}    <li role="status">${escapeJsxText(str('loadingText') ?? '명령 불러오는 중…')}</li>`]
        : items.map((o) => `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}"${o.disabled ? ' aria-disabled="true"' : ''}>${escapeJsxText(o.label)}</li>`)),
      ...(!busy && items.length === 0 && str('emptyText')
        ? [`${indent}    <li>${escapeJsxText(str('emptyText')!)}</li>`] : []),
      `${indent}  </ul>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'calendar') {
    const selected = str('selected');
    const range = [
      ...(str('min') ? [`data-min="${escapeJsxAttr(str('min')!)}"`] : []),
      ...(str('max') ? [`data-max="${escapeJsxAttr(str('max')!)}"`] : []),
      ...(str('disabledDates')
        ? [`data-disabled-dates="${escapeJsxAttr(str('disabledDates')!)}"`]
        : []),
    ];
    const calError = str('error');
    const calHelp = str('helperText');
    return [
      `${indent}<div ${[...attrs, ...range].join(' ')} role="group"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${props.required === true ? ' aria-required="true"' : ''}${calError ? ' aria-invalid="true"' : ''}>`,
      ...(str('name')
        ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(selected ?? '')}" />`]
        : []),
      ...(selected
        ? [`${indent}  <time datetime="${escapeJsxAttr(selected)}" aria-current="date">${escapeJsxText(selected)}</time>`]
        : []),
      ...(calError
        ? [`${indent}  <span class="atom-field-error">${escapeJsxText(calError)}</span>`]
        : calHelp
          ? [`${indent}  <span class="atom-field-help">${escapeJsxText(calHelp)}</span>`]
          : []),
      `${indent}</div>`,
    ];
  }
  if (id === 'table') {
    // Same scalar spelling as React: columns/rows become real
    // thead/tbody structure; children text alone used to land as bare
    // text inside <table>. It names the table when there is no caption.
    const parsed = parsePlanTable(props.columns, props.rows);
    const table = parsed.table ?? { columns: null, rows: null };
    const caption = str('caption');
    const emptyText = str('emptyText');
    const classes = [...attrs];
    // attrs[0] is the class attribute; striped/hoverable are the real
    // Table props, carried by their shipped CSS classes here.
    if (props.striped === true) classes[0] = classes[0].replace(/"$/, ' atom-table-striped"');
    if (props.hoverable === true) classes[0] = classes[0].replace(/"$/, ' atom-table-hoverable"');
    const name = caption ?? str('regionLabel') ?? text;
    const busy = props.loading === true;
    const lines = [
      `${indent}<table ${classes.join(' ')}${name && !caption ? ` aria-label="${escapeJsxAttr(name)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
    ];
    if (caption) lines.push(`${indent}  <caption>${escapeJsxText(caption)}</caption>`);
    if (table.columns) {
      lines.push(
        `${indent}  <thead>`,
        `${indent}    <tr>`,
        ...table.columns.map((c) => {
          if (!c.sortable) return `${indent}      <th scope="col">${escapeJsxText(c.label)}</th>`;
          const ariaSort = c.sortDirection === 'asc' ? 'ascending' : c.sortDirection === 'desc' ? 'descending' : 'none';
          const glyph = c.sortDirection === 'asc' ? '▲' : c.sortDirection === 'desc' ? '▼' : '↕';
          return `${indent}      <th scope="col" aria-sort="${ariaSort}"><button type="button" class="atom-table-sort-btn"><span>${escapeJsxText(c.label)}</span><span aria-hidden="true" class="atom-table-sort-glyph">${glyph}</span></button></th>`;
        }),
        `${indent}    </tr>`,
        `${indent}  </thead>`,
      );
    }
    if (table.rows || emptyText || busy) {
      lines.push(`${indent}  <tbody>`);
      if (table.rows) {
        for (const row of table.rows) {
          lines.push(
            `${indent}    <tr>`,
            ...row.map((cell) => `${indent}      <td>${escapeJsxText(cell)}</td>`),
            `${indent}    </tr>`,
          );
        }
      } else if (busy) {
        lines.push(
          `${indent}    <tr>`,
          `${indent}      <td colspan="${table.columns?.length ?? 1}" role="status">${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</td>`,
          `${indent}    </tr>`,
        );
      } else if (emptyText) {
        lines.push(
          `${indent}    <tr>`,
          `${indent}      <td colspan="${table.columns?.length ?? 1}">${escapeJsxText(emptyText)}</td>`,
          `${indent}    </tr>`,
        );
      }
      lines.push(`${indent}  </tbody>`);
    }
    lines.push(`${indent}</table>`);
    return lines;
  }
  if (id === 'pagination') {
    const total = typeof props.totalPages === 'number' ? props.totalPages : 5;
    const current = typeof props.currentPage === 'number' ? props.currentPage : 1;
    const navLabel = str('aria-label') ?? ({ ko: '페이지 네비게이션', en: 'Pagination', ja: 'ページネーション' } as Record<string, string>)[str('locale') ?? 'ko'] ?? '페이지 네비게이션';
    const template = str('pageHrefTemplate');
    if (!template) {
      return [
        `${indent}<nav ${attrs.join(' ')} aria-label="${escapeJsxAttr(navLabel)}">`,
        ...Array.from({ length: total }, (_, i) =>
          `${indent}  <a href="#"${i + 1 === current ? ' aria-current="page"' : ''}>${i + 1}</a>`),
        `${indent}</nav>`,
      ];
    }
    // Link pagination: substitute the page number into every {page},
    // and prev/next at the boundaries are href-less disabled anchors
    // (anchors have no disabled attribute), like the React component.
    const labels = ({
      ko: { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` },
      en: { prev: 'Previous', prevPage: 'Previous page', next: 'Next', nextPage: 'Next page', page: (p: number) => `Page ${p}` },
      ja: { prev: '前へ', prevPage: '前のページ', next: '次へ', nextPage: '次のページ', page: (p: number) => `${p}ページ` },
    } as Record<string, { prev: string; prevPage: string; next: string; nextPage: string; page: (p: number) => string }>)[str('locale') ?? 'ko']
      ?? { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` };
    const hrefFor = (page: number) => escapeJsxAttr(template.split('{page}').join(String(page)));
    const control = (page: number, content: string, ariaLabelText: string, disabled: boolean, active = false) => {
      const cls = active ? 'atom-pagination-btn atom-pagination-active' : 'atom-pagination-btn';
      return disabled
        ? `${indent}  <a class="${cls}" aria-label="${escapeJsxAttr(ariaLabelText)}" aria-disabled="true" tabindex="-1">${content}</a>`
        : `${indent}  <a class="${cls}" href="${hrefFor(page)}"${active ? ' aria-current="page"' : ''} aria-label="${escapeJsxAttr(ariaLabelText)}">${content}</a>`;
    };
    return [
      `${indent}<nav ${attrs.join(' ')} aria-label="${escapeJsxAttr(navLabel)}">`,
      control(current - 1, `&lt; ${escapeJsxText(labels.prev)}`, labels.prevPage, current <= 1),
      ...Array.from({ length: total }, (_, i) =>
        control(i + 1, String(i + 1), labels.page(i + 1), false, i + 1 === current)),
      control(current + 1, `${escapeJsxText(labels.next)} &gt;`, labels.nextPage, current >= total),
      `${indent}</nav>`,
    ];
  }
  if (id === 'accordion') {
    const parsedItems = parsePlanOptions(props.items, 'items').options;
    const busy = props.loading === true;
    if (!parsedItems && (busy || str('emptyText'))) {
      return [
        `${indent}<div ${attrs.join(' ')}${busy ? ' aria-busy="true"' : ''}>`,
        `${indent}  <p role="status">${escapeJsxText(busy ? (str('loadingText') ?? '불러오는 중…') : str('emptyText')!)}</p>`,
        `${indent}</div>`,
      ];
    }
    const items = parsedItems
      ?? [{ value: text ?? '항목', label: text ?? '항목' }];
    return [
      `${indent}<div ${attrs.join(' ')}${busy ? ' aria-busy="true"' : ''}>`,
      ...items.flatMap((item, i) => [
        `${indent}  <details class="atom-accordion-item"${(str('openIds') ?? '').split(',').map((v) => v.trim()).includes(`item-${i + 1}`) ? ' open' : ''}>`,
        `${indent}    <summary class="atom-accordion-trigger"${item.disabled ? ' aria-disabled="true"' : ''}>${escapeJsxText(item.value)}</summary>`,
        ...(item.label !== item.value
          ? [`${indent}    <div class="atom-accordion-content">${escapeJsxText(item.label)}</div>`] : []),
        `${indent}  </details>`,
      ]),
      `${indent}</div>`,
    ];
  }
  if (id === 'dropdown-menu') {
    const items = parsePlanOptions(props.items, 'items', undefined, { allowHref: true }).options ?? [];
    return [
      `${indent}<details ${attrs.join(' ')}>`,
      `${indent}  <summary>${escapeJsxText(str('trigger') ?? text ?? '메뉴')}</summary>`,
      `${indent}  <ul>`,
      // A link item is an anchor; a disabled one drops its href
      // (anchors have no disabled attribute) and carries aria-disabled.
      ...items.map((item) => item.href
        ? (item.disabled
          ? `${indent}    <li><a data-value="${escapeJsxAttr(item.value)}" aria-disabled="true">${escapeJsxText(item.label)}</a></li>`
          : `${indent}    <li><a href="${escapeJsxAttr(item.href)}" data-value="${escapeJsxAttr(item.value)}">${escapeJsxText(item.label)}</a></li>`)
        : `${indent}    <li><button type="button" data-value="${escapeJsxAttr(item.value)}"${item.disabled ? ' disabled' : ''}>${escapeJsxText(item.label)}</button></li>`),
      ...(items.length === 0 && str('emptyText')
        ? [`${indent}    <li aria-disabled="true">${escapeJsxText(str('emptyText')!)}</li>`] : []),
      `${indent}  </ul>`,
      `${indent}</details>`,
    ];
  }

  // Generic container / display component. Container/Layout `as` picks
  // the semantic element (validation restricts it to sectioning/landmark
  // tags; re-check here so an unvalidated plan cannot inject a tag name).
  const semanticAs = (id === 'container' || id === 'layout')
    && typeof props.as === 'string'
    && ['div', 'section', 'main', 'article', 'aside', 'nav', 'header', 'footer'].includes(props.as)
    ? props.as
    : null;
  // A link card is an anchor, not a section: href/target/rel survive,
  // _blank merges noopener noreferrer, disabled drops href (anchors have
  // no disabled attribute) and leaves the tab order.
  const cardHref = id === 'card' && typeof props.href === 'string' ? props.href : null;
  const tag = cardHref !== null ? 'a' : semanticAs ?? HTML_ELEMENT[id] ?? 'div';
  let cardLinkAttrs = '';
  if (cardHref !== null) {
    if (props.disabled === true) {
      cardLinkAttrs = ' aria-disabled="true" tabindex="-1"';
    } else {
      const target = str('target');
      const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
      if (target === '_blank') {
        for (const token of ['noopener', 'noreferrer']) {
          if (!relTokens.includes(token)) relTokens.push(token);
        }
      }
      cardLinkAttrs = ` href="${escapeJsxAttr(cardHref)}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}`;
    }
  }
  const role = id === 'alert' ? ' role="alert"'
    : id === 'toast' ? ' role="status"'
    : (id === 'modal' || id === 'sheet' || id === 'offcanvas') ? ' role="dialog" aria-modal="true"'
    : '';
  const ariaLabel = str('aria-label') ?? ((id === 'modal' || id === 'sheet' || id === 'offcanvas') ? str('title') : null);
  const open = `${indent}<${tag} ${attrs.join(' ')}${cardLinkAttrs}${role}${ariaLabel ? ` aria-label="${escapeJsxAttr(ariaLabel)}"` : ''}>`;
  const lines = [open];
  if ((id === 'alert' || id === 'toast' || id === 'modal' || id === 'sheet' || id === 'offcanvas') && str('title')) {
    lines.push(`${indent}  <p class="atom-${id}-title">${escapeJsxText(str('title')!)}</p>`);
  }
  if ((id === 'alert' || id === 'toast' || id === 'offcanvas') && str('description')) {
    lines.push(`${indent}  <p class="atom-${id}-description">${escapeJsxText(str('description')!)}</p>`);
  }
  if (id === 'tooltip' && str('content')) {
    lines.push(`${indent}  <span role="tooltip">${escapeJsxText(str('content')!)}</span>`);
  }
  if (text && !HTML_NO_TEXT.has(id)) lines.push(`${indent}  ${escapeJsxText(text)}`);
  for (const child of childNodes) lines.push(...renderHtmlNode(child, depth + 1, ctx));
  lines.push(`${indent}</${tag}>`);
  return lines;
}

function planHeaderComment(plan: CompositionPlan, manifest: AtomManifest, format: 'html' | 'vue'): string[] {
  return [
    `<!-- Generated by \`atomsystem plan --code --format=${format}\` from plan ${planIdForComment(plan.id)} (manifest ${manifest.contentHash.slice(0, 12)}). -->`,
    '<!-- Only registered components/props/tokens; edit the plan, not this file. Link css/atom-ui.css (token variables + .atom-* classes) for styling. -->',
  ];
}

/** Emits pure semantic HTML (.atom-* classes) from a validated plan. */
export function planToHtmlCode(plan: CompositionPlan, manifest: AtomManifest): string {
  const body = renderHtmlNode(plan.root, 0, { fieldSeq: 0 });
  return [...planHeaderComment(plan, manifest, 'html'), ...body, ''].join('\n');
}

/** Emits a Vue 3 single-file component from a validated plan. */
export function planToVueCode(plan: CompositionPlan, manifest: AtomManifest): string {
  const body = renderHtmlNode(plan.root, 1, { fieldSeq: 0 });
  return [
    ...planHeaderComment(plan, manifest, 'vue'),
    '<script setup lang="ts">',
    '// Static markup generated from the composition plan; wire state/handlers here.',
    '</script>',
    '',
    '<template>',
    ...body,
    '</template>',
    '',
  ].join('\n');
}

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
