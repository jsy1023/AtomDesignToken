// React JSX emitter for validated composition plans.
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import {
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  splitPlanSlashLabels,
  type PlanTabLabel,
  type PlanTreeNode,
} from '../../../packages/figma-plugin/src/planOptions';
import type { AtomManifest } from '../atomManifest';
import { componentExportName, componentModulePath, componentName, escapeJsxAttr, escapeJsxText, nodeLayoutCss, planDefaultLabel, planIdForComment, planLayoutCss, reactPlanFunctionName, reactPlanImports, reactStyleObject } from './shared';
import { AT_ALIAS_FIX, formatMissingComponentWarnings, type AtAliasStatus } from './alias';

import { SUPPORTS_COMPONENT_TYPE, SUPPORTS_VARIANT, SUPPORTS_VARIABLE, SUPPORTS_SIZE, SUPPORTS_STATUS, INTERACTIVE_STATUSES, VARIANT_VALUES, GENERIC_TYPES, NO_STYLE, NO_CHILDREN, EXPORT_NAME, EXPORT_NAME_BY_ID, nonScalarPlaceholderAttrs } from './reactSupport';

function renderNode(node: CompositionNode, manifest: AtomManifest, depth: number, used: Map<string, string>, defaultNames: Set<string>): string[] {
  const fileName = componentName(node.component, manifest);
  const manifestEntry = manifest.components.find((c) => c.id === node.component);
  // A local acronym export (HTMLCard in html-card.tsx) does not
  // survive the id round-trip; the manifest records the identifier
  // the file actually exports, and importing the reconstructed
  // Htmlcard would not build.
  const name = EXPORT_NAME_BY_ID[node.component] ?? manifestEntry?.exportName
    ?? EXPORT_NAME[fileName]
    ?? componentExportName(node.component, fileName);
  // Submit-registered components are scaffolded with every design axis;
  // the manifest records that in planAxes, and it wins over the built-in
  // name tables below (which would silently drop their axes).
  const planAxes = manifestEntry?.planAxes;
  const supportsComponentType = planAxes ? planAxes.componentType : SUPPORTS_COMPONENT_TYPE.has(name);
  const supportsVariable = planAxes ? planAxes.variable : SUPPORTS_VARIABLE.has(name);
  const supportsVariant = planAxes ? planAxes.variant : SUPPORTS_VARIANT.has(name);
  const supportsStatus = planAxes ? planAxes.status : SUPPORTS_STATUS.has(name);
  const supportedSizes = planAxes ? planAxes.sizes : SUPPORTS_SIZE[name];
  used.set(name, componentModulePath(node.component, manifest));
  if (manifestEntry?.exportKind === 'default') defaultNames.add(name);
  const indent = '  '.repeat(depth);
  const attrs: string[] = [];
  const text = typeof node.props?.children === 'string' ? node.props.children : null;
  for (const [key, value] of Object.entries(node.props ?? {})) {
    if (key === 'children') continue;
    // A scalar for a non-scalar prop never compiles; validation
    // rejects it, and a hand-built plan gets the placeholder below.
    if (manifestEntry?.nonScalarProps?.[key]) continue;
    if (key === 'componentType' && !supportsComponentType) continue;
    if (key === 'type') {
      // Plan "type" is the design type; it maps to componentType where the
      // component has one, and is dropped otherwise (never emit type=,
      // which collides with the HTML type attribute on Button/Input).
      if (supportsComponentType && !GENERIC_TYPES.has(String(value))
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
        // TokenSelect options are TokenOption {id, name, value}, not
        // the {value, label} choice shape; emitting the choice shape
        // generated JSX that does not typecheck.
        const items = parsed.options
          .map((o) => name === 'TokenSelect'
            ? `{ id: ${JSON.stringify(o.value)}, name: ${JSON.stringify(o.label)}, value: ${JSON.stringify(o.value)} }`
            : `{ value: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)}${o.disabled ? ', disabled: true' : ''} }`)
          .join(', ');
        attrs.push(`options={[${items}]}`);
      }
      continue;
    }
    if (key === 'items' && ['Accordion', 'DropdownMenu', 'CommandPalette', 'BottomNav', 'Breadcrumb', 'Stepper'].includes(name)) {
      // Same scalar spelling as options: Accordion "제목:내용, …",
      // DropdownMenu/CommandPalette/BottomNav "edit:수정, …" (id:label),
      // Breadcrumb "홈:/, 프로필" (label:href, bare = current page).
      const parsed = parsePlanOptions(value, 'items', undefined, { allowHref: name === 'BottomNav' || name === 'DropdownMenu' || name === 'Stepper' || name === 'CommandPalette', allowBadge: name === 'BottomNav' });
      if (parsed.options) {
        const items = parsed.options.map((o, i) => name === 'Accordion'
          ? `{ id: 'item-${i + 1}', title: ${JSON.stringify(o.value)}, content: ${JSON.stringify(o.label === o.value ? '' : o.label)}${o.disabled ? ', disabled: true' : ''} }`
          : name === 'Breadcrumb'
            ? (o.label === o.value
              ? `{ label: ${JSON.stringify(o.value)} }`
              : `{ label: ${JSON.stringify(o.value)}, href: ${JSON.stringify(o.label)} }`)
            : `{ id: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)}${o.href ? `, href: ${JSON.stringify(o.href)}` : ''}${o.badge ? `, badge: ${JSON.stringify(o.badge)}` : ''}${o.disabled ? ', disabled: true' : ''} }`).join(', ');
        // Stepper takes the same spelling as `steps` objects; the id
        // segment only keys the entry, the component has no step ids.
        if (name === 'Stepper') {
          const steps = parsed.options.map((o) => o.href || o.disabled
            ? `{ label: ${JSON.stringify(o.label)}${o.href ? `, href: ${JSON.stringify(o.href)}` : ''}${o.disabled ? ', disabled: true' : ''} }`
            : JSON.stringify(o.label)).join(', ');
          attrs.push(`steps={[${steps}]}`);
        } else {
          attrs.push(`items={[${items}]}`);
        }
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
        const renderTreeNode = (n: PlanTreeNode): string => {
          const fields = [
            `id: ${JSON.stringify(n.id)}`,
            `label: ${JSON.stringify(n.label)}`,
            ...(n.href ? [`href: ${JSON.stringify(n.href)}`] : []),
            ...(n.disabled ? ['disabled: true'] : []),
            ...(n.children ? [`children: [${n.children.map(renderTreeNode).join(', ')}]`] : []),
          ];
          return `{ ${fields.join(', ')} }`;
        };
        attrs.push(`data={[${parsed.nodes.map(renderTreeNode).join(', ')}]}`);
      }
      continue;
    }
    if (key === 'columns' && name === 'Footer') {
      // Plan spelling "제품:기능=/features; 회사:소개=/about" becomes the
      // structured columns prop; the scalar itself is not valid JSX input.
      const parsed = parsePlanFooterColumns(value);
      if (parsed.columns) {
        const cols = parsed.columns.map((c) => {
          const links = c.links.map((l) => `{ label: ${JSON.stringify(l.label)}, href: ${JSON.stringify(l.href)} }`).join(', ');
          return `{ title: ${JSON.stringify(c.title)}, links: [${links}] }`;
        }).join(', ');
        attrs.push(`columns={[${cols}]}`);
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
    if (key === 'removable') {
      // Plan spelling for Badge onRemove: a plan cannot carry a callback,
      // so removable:true emits a handler stub to wire to filter state.
      if (name === 'Badge' && value === true) attrs.push('onRemove={() => { /* TODO: remove this chip */ }}');
      continue;
    }
    if (key === 'size' && !supportedSizes?.includes(String(value))) continue;
    if (key === 'status' && !(supportsStatus && INTERACTIVE_STATUSES.has(String(value)))) continue;
    if (key === 'variable' && !supportsVariable) continue;
    if (key === 'variant' && !supportsVariant) {
      if (supportsVariable && node.props?.variable === undefined) {
        attrs.push(`variable="${escapeJsxAttr(String(value))}"`);
      }
      continue;
    }
    if (key === 'variant' && VARIANT_VALUES[name] && !VARIANT_VALUES[name].includes(String(value))) continue;
    attrs.push(typeof value === 'string' ? `${key}="${escapeJsxAttr(value)}"` : `${key}={${JSON.stringify(value)}}`);
  }
  // Required-prop defaults / children mapping so output compiles as-is.
  if (name === 'Accordion' && !attrs.some((a) => a.startsWith('items='))) {
    attrs.push(`items={[{ id: 'item-1', title: ${JSON.stringify(text ?? planDefaultLabel(node.props?.locale, 'item'))}, content: '' }]}`);
  }
  if (name === 'Chart' && !attrs.some((a) => a.startsWith('data='))) attrs.push('data={[]}');
  if ((name === 'Combobox' || name === 'RadioGroup' || name === 'ToggleGroup' || name === 'TokenSelect')
    && !attrs.some((a) => a.startsWith('options='))) {
    attrs.push('options={[]}');
  }
  if (name === 'CommandPalette' && !attrs.some((a) => a.startsWith('items='))) attrs.push('items={[]}');
  if (name === 'DropdownMenu') {
    if (!attrs.some((a) => a.startsWith('trigger='))) attrs.push(`trigger={${JSON.stringify(text ?? planDefaultLabel(node.props?.locale, 'menu'))}}`);
    if (!attrs.some((a) => a.startsWith('items='))) attrs.push('items={[]}');
  }
  // Dialogs are uncontrolled with a built-in trigger: isOpen={false} with a
  // no-op onClose generated a screen whose dialog could never open.
  if ((name === 'Modal' || name === 'Offcanvas')
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push(`trigger="${planDefaultLabel(node.props?.locale, 'open')}"`);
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
    && !attrs.some((a) => a.startsWith('trigger=') || a.startsWith('isOpen='))) attrs.push(`trigger="${planDefaultLabel(node.props?.locale, 'open')}"`);
  attrs.push(...nonScalarPlaceholderAttrs(manifestEntry, attrs));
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
    const labels = splitPlanSlashLabels(text ?? '');
    const items = labels.map((label) => `{ label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  if (name === 'Stepper') {
    if (!hasAttr('steps')) {
      const labels = splitPlanSlashLabels(text ?? '');
      attrs.push(`steps={[${labels.map((l) => JSON.stringify(l)).join(', ')}]}`);
    }
    if (!attrs.some((a) => a.startsWith('current='))) attrs.push('current={0}');
  }
  if (name === 'Pagination') {
    if (!attrs.some((a) => a.startsWith('defaultPage='))) attrs.push('defaultPage={1}');
    if (!attrs.some((a) => a.startsWith('totalPages='))) attrs.push('totalPages={5}');
  }
  if (name === 'BottomNav' && !hasAttr('items')) {
    const labels = splitPlanSlashLabels(text ?? '');
    const items = labels.map((label, i) => `{ id: 'item-${i}', label: ${JSON.stringify(label)} }`).join(', ');
    attrs.push(`items={[${items}]}`);
  }
  const styleEntries = NO_STYLE.has(name) ? [] : nodeLayoutCss(node.layout);
  if (styleEntries.length > 0) attrs.push(`style={${reactStyleObject(styleEntries)}}`);
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  if (name === 'Tabs' && text && childNodes.length === 0) {
    // Plan spelling (templates): children "전체 / 진행 중 / 완료" is the
    // tab label list. Emitting it as text produced a Tabs with no tabs.
    const tabs: PlanTabLabel[] = parsePlanTabLabels(text).tabs
      ?? splitPlanSlashLabels(text).map((label) => ({ label }));
    if (tabs.length > 0) {
      used.set('TabsList', 'components/ui/Tabs');
      used.set('TabsTrigger', 'components/ui/Tabs');
      // Plan defaultValue names the tab label; the generated trigger
      // values are tab-N, so map the label to its value (validation
      // already refused absent/disabled labels).
      const named = typeof node.props?.defaultValue === 'string'
        ? tabs.findIndex((t) => t.label === node.props!.defaultValue && !t.disabled)
        : -1;
      // The accessible name belongs on the tablist role (TabsList),
      // not the Tabs wrapper div, which has no role to name.
      const restAttrs = attrs.filter((a) => !a.startsWith('defaultValue=') && !a.startsWith('aria-label='));
      const attrText = restAttrs.length > 0 ? ` ${restAttrs.join(' ')}` : '';
      const listName = typeof node.props?.['aria-label'] === 'string'
        ? ` aria-label="${escapeJsxAttr(node.props['aria-label'])}"` : '';
      // Open on the first selectable tab: defaultValue naming a disabled
      // tab would show its panel behind a trigger nobody can press.
      const firstEnabled = tabs.findIndex((t) => !t.disabled);
      const openIndex = named >= 0 ? named : firstEnabled >= 0 ? firstEnabled : 0;
      return [
        `${indent}<Tabs${attrText} defaultValue="tab-${openIndex + 1}">`,
        `${indent}  <TabsList${listName}>`,
        ...tabs.map((tab, i) => `${indent}    <TabsTrigger value="tab-${i + 1}"${tab.href ? ` href=${JSON.stringify(tab.href)}` : ''}${tab.disabled ? ' disabled' : ''}>${escapeJsxText(tab.label)}</TabsTrigger>`),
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
    if (table.rows || emptyText) used.set('TableBody', 'components/ui/Table');
    if (caption) used.set('TableCaption', 'components/ui/Table');
    if (table.rows || emptyText) used.set('TableCell', 'components/ui/Table');
    if (table.columns) used.set('TableHead', 'components/ui/Table');
    if (table.columns) used.set('TableHeader', 'components/ui/Table');
    used.set('TableRow', 'components/ui/Table');
    const lines = [`${indent}<Table${attrText}>`];
    if (caption) {
      used.set('TableCaption', 'components/ui/Table');
      lines.push(`${indent}  <TableCaption>${escapeJsxText(caption)}</TableCaption>`);
    }
    if (table.columns) {
      used.set('TableHeader', 'components/ui/Table');
      used.set('TableRow', 'components/ui/Table');
      used.set('TableHead', 'components/ui/Table');
      lines.push(
        `${indent}  <TableHeader>`,
        `${indent}    <TableRow>`,
        ...table.columns.map((c) => `${indent}      <TableHead${c.sortable ? ' sortable' : ''}${c.sortDirection ? ` sortDirection="${c.sortDirection}"` : ''}>${escapeJsxText(c.label)}</TableHead>`),
        `${indent}    </TableRow>`,
        `${indent}  </TableHeader>`,
      );
    }
    if (table.rows || emptyText) {
      used.set('TableBody', 'components/ui/Table');
      used.set('TableRow', 'components/ui/Table');
      used.set('TableCell', 'components/ui/Table');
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
    : NEEDS_CHILDREN.has(name) && childNodes.length === 0 ? (text ?? planDefaultLabel(node.props?.locale, 'content')) : null;
  if (childNodes.length === 0) {
    return showText
      ? [`${indent}<${name}${attrText}>${escapeJsxText(showText)}</${name}>`]
      : [`${indent}<${name}${attrText} />`];
  }
  const lines = [`${indent}<${name}${attrText}>`];
  if (showText) lines.push(`${indent}  ${escapeJsxText(showText)}`);
  for (const child of childNodes) lines.push(...renderNode(child, manifest, depth + 1, used, defaultNames));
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

export function planToReactCode(
  plan: CompositionPlan,
  manifest: AtomManifest,
  options?: { aliasStatus?: AtAliasStatus },
): string {
  const used = new Map<string, string>();
  const defaultNames = new Set<string>();
  const layoutCss = planLayoutCss(plan.layout);
  const inner = renderNode(plan.root, manifest, layoutCss.length > 0 ? 3 : 2, used, defaultNames);
  const body = layoutCss.length > 0
    ? [
        `    <div style={${reactStyleObject(layoutCss)}}>`,
        ...inner,
        '    </div>',
      ]
    : inner;
  const imports = reactPlanImports(used, defaultNames);
  const fnName = reactPlanFunctionName(plan.id);
  return [
    `// Generated by \`atomsystem plan --code\` from plan ${planIdForComment(plan.id)} (manifest ${manifest.contentHash.slice(0, 12)}).`,
    '// Only registered components/props/tokens; edit the plan, not this file.',
    ...formatMissingComponentWarnings(plan, manifest, 'en').map((line) => `// ${line}`),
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

