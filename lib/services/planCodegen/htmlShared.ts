// Shared HTML/Vue emitter state and class/style helpers.
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import { splitPlanSlashLabels, type PlanOption } from '../../../packages/figma-plugin/src/planOptions';
import type { AtomManifest } from '../atomManifest';
import { escapeJsxAttr, nodeLayoutCss, planIdForComment } from './shared';

export const HTML_ELEMENT: Record<string, string> = {
  button: 'button', badge: 'span', avatar: 'span', separator: 'hr',
  breadcrumb: 'nav', 'bottom-nav': 'nav', pagination: 'nav', navbar: 'header',
  sidebar: 'aside', table: 'table', alert: 'div', toast: 'div',
  modal: 'section', sheet: 'section', offcanvas: 'section',
  container: 'section', card: 'section', layout: 'div', nav: 'nav',
  tabs: 'div', stepper: 'ol', progress: 'div', skeleton: 'div',
  tooltip: 'span', chart: 'figure', calendar: 'div', tree: 'ul',
  'command-palette': 'div', 'theme-switcher': 'div', footer: 'footer',
  section: 'section', split: 'div', grid: 'div', stack: 'div',
};
// Real atom-ui.css class aliases where the shipped class differs from id.
const HTML_CLASS_ALIAS: Record<string, string> = { button: 'atom-btn', tooltip: 'atom-tooltip-wrapper' };
export const HTML_FORM_CONTROLS = new Set([
  'input', 'textarea', 'select', 'combobox', 'date-picker', 'token-select',
  'checkbox', 'switch', 'slider', 'rating', 'radio', 'toggle-group',
]);
export const HTML_NO_TEXT = new Set([
  'input', 'textarea', 'select', 'combobox', 'date-picker', 'token-select',
  'checkbox', 'switch', 'slider', 'rating', 'radio', 'toggle-group',
  'separator', 'skeleton', 'calendar', 'chart', 'tree', 'command-palette',
  'theme-switcher', 'progress', 'avatar', 'tabs', 'breadcrumb', 'stepper',
  'bottom-nav', 'pagination', 'accordion', 'dropdown-menu', 'media', 'footer',
]);
const SAFE_CLASS_VALUE = /^[a-z0-9][a-z0-9-]*$/i;

export interface HtmlContext {
  fieldSeq: number;
  usedIds: Set<string>;
  /** Local (non-package) component id -> its registered prop names. */
  localProps: Map<string, string[]>;
}

/**
 * Next generated id (`<prefix>-<n>`) that neither the plan nor an
 * earlier generated element claims. A plan may legitimately name a
 * section "atom-field-1"; the first unlabeled field must not reuse it
 * (duplicate id attributes, label for= resolving to the section).
 * `reservedSuffixes` also keeps derived ids ("<id>-message") unique.
 */
export function nextGeneratedId(
  ctx: HtmlContext, prefix: string, reservedSuffixes: string[] = [],
): string {
  let candidate: string;
  do {
    ctx.fieldSeq += 1;
    candidate = `${prefix}-${ctx.fieldSeq}`;
  } while (
    ctx.usedIds.has(candidate)
    || reservedSuffixes.some((suffix) => ctx.usedIds.has(`${candidate}${suffix}`))
  );
  ctx.usedIds.add(candidate);
  for (const suffix of reservedSuffixes) ctx.usedIds.add(`${candidate}${suffix}`);
  return candidate;
}

export function htmlClasses(node: CompositionNode): string {
  const classes = [`atom-${node.component}`];
  const alias = HTML_CLASS_ALIAS[node.component];
  if (alias) classes.push(alias);
  for (const key of ['variant', 'variable', 'componentType', 'type', 'size', 'status']) {
    const value = node.props?.[key];
    if (typeof value === 'string' && SAFE_CLASS_VALUE.test(value)) {
      // Status is a shared axis: the React components emit
      // atom-status--<value> (skipping default) and the shipped CSS
      // styles that class, not atom-<component>--<value>.
      if (key === 'status' && value === 'default') continue;
      // Container size is a single-dash width class
      // (.atom-container-xl), handled below; the generic
      // atom-container--<size> matches no shipped rule.
      if (key === 'size' && node.component === 'container') continue;
      // Button type/size use atom-btn--type-<value> / atom-btn-size-<value>
      // (components/ui/Button.tsx), handled below; the generic
      // atom-button--<value> suffixes match no shipped rule.
      if (node.component === 'button' && (key === 'componentType' || key === 'type' || key === 'size')) continue;
      // Alert tone/type use atom-alert--<tone> / atom-alert--type-<type>
      // (components/ui/Alert.tsx), handled below; the generic
      // atom-alert--<type> suffix matches no shipped rule.
      if (node.component === 'alert' && key !== 'status' && key !== 'size') continue;
      // Avatar size is a single-dash class (.atom-avatar-lg), handled
      // below; the generic atom-avatar--<size> matches no shipped rule.
      if (node.component === 'avatar' && key === 'size') continue;
      // Modal size is a single-dash width-cap class (.atom-modal-md),
      // handled below; the generic atom-modal--<size> matches no rule.
      if (node.component === 'modal' && key === 'size') continue;
      // Offcanvas size is placement-dependent atom-u-* utilities
      // (components/ui/Offcanvas.tsx), handled below; the generic
      // atom-offcanvas--<size> matches no shipped rule.
      if (node.component === 'offcanvas' && key === 'size') continue;
      // Rating/ToggleGroup size is a single-dash class
      // (.atom-rating-lg, .atom-toggle-group-sm), handled below; the
      // generic atom-<component>--<size> matches no shipped rule.
      if ((node.component === 'rating' || node.component === 'toggle-group') && key === 'size') continue;
      // TokenSelect size is atom-u-* height/text/padding utilities on
      // the trigger (components/ui/TokenSelect.tsx), handled below;
      // the generic atom-token-select--<size> matches no shipped rule.
      if (node.component === 'token-select' && key === 'size') continue;
      // Nav/ThemeSwitcher size is link/trigger metrics (atom-u-*
      // text/height utilities, components/ui/Nav.tsx and
      // ThemeSwitcher.tsx), handled below; the generic
      // atom-nav--<size> / atom-theme-switcher--<size> matches no rule.
      if ((node.component === 'nav' || node.component === 'theme-switcher') && key === 'size') continue;
      // Sidebar type uses atom-sidebar--type-<value>
      // (components/ui/Sidebar.tsx), handled below; the generic
      // atom-sidebar--dark-side matches no shipped rule.
      if (node.component === 'sidebar' && (key === 'componentType' || key === 'type')) continue;
      const cls = key === 'status' ? `atom-status--${value}`
        // React Toast normalizes the legacy 'action' alias.
        : node.component === 'toast' && value === 'action' ? 'atom-toast--action-undo'
        : `atom-${node.component}--${value}`;
      if (!classes.includes(cls)) classes.push(cls);
    }
  }
  // Section/Split layout props are real shipped classes (surface band,
  // ratio grid, gap/align), not generic --<value> suffixes.
  const props = node.props ?? {};
  // Layout primitives carry React defaults (components/ui/Layout.tsx);
  // static markup must spell them out or the same plan renders with no
  // section rhythm, one grid column, a stacked split, a row stack.
  const str = (value: unknown, fallback: string) =>
    typeof value === 'string' && SAFE_CLASS_VALUE.test(value) ? value : fallback;
  if (node.component === 'button') {
    // Mirror React Button: variant defaults to primary and styles via
    // atom-btn-<variant> (+ atom-btn-danger for destructive/danger);
    // without this a primary CTA is a bare .atom-btn in static markup.
    const rawVariant = typeof props.variable === 'string' ? props.variable
      : typeof props.variant === 'string' ? props.variant : 'primary';
    const variant = SAFE_CLASS_VALUE.test(rawVariant) ? rawVariant : 'primary';
    const normalized = variant === 'danger' ? 'destructive' : variant;
    classes.push(`atom-btn-${normalized}`);
    if (normalized === 'destructive') classes.push('atom-btn-danger');
    const type = typeof props.componentType === 'string' ? props.componentType
      : typeof props.type === 'string' ? props.type : null;
    if (type && SAFE_CLASS_VALUE.test(type)) classes.push(`atom-btn--type-${type}`);
    if (props.size === 'sm' || props.size === 'lg') classes.push(`atom-btn-size-${props.size}`);
    if (props.isIconOnly === true) classes.push('atom-btn-icon');
  }
  if (node.component === 'alert') {
    // Mirror React Alert: tone defaults to info (danger/error normalize
    // to destructive), type defaults to soft, and the layout class
    // carries padding/flex; without these a static alert is unstyled.
    const rawTone = typeof props.variable === 'string' ? props.variable
      : typeof props.variant === 'string' ? props.variant : 'info';
    const tone = SAFE_CLASS_VALUE.test(rawTone)
      ? (rawTone === 'danger' || rawTone === 'error' ? 'destructive' : rawTone)
      : 'info';
    classes.push(`atom-alert--${tone}`);
    const type = typeof props.componentType === 'string' ? props.componentType
      : typeof props.type === 'string' ? props.type : 'soft';
    classes.push(`atom-alert--type-${SAFE_CLASS_VALUE.test(type) ? type : 'soft'}`);
    classes.push('atom-alert-layout');
  }
  if (node.component === 'section') {
    const spacing = str(props.spacing, 'md');
    if (spacing !== 'none') classes.push(`atom-section-${spacing}`);
    if (typeof props.surface === 'string') classes.push(`atom-section-surface-${props.surface}`);
    if (props.bordered === true) classes.push('atom-section-bordered');
  }
  if (node.component === 'grid') {
    const cols = typeof props.cols === 'number' ? props.cols : 3;
    classes.push(`atom-grid-cols-${cols}`);
    classes.push(`atom-gap-${str(props.gap, '4')}`);
  }
  if (node.component === 'stack') {
    classes.push(`atom-stack-${str(props.direction, 'vertical')}`);
    classes.push(`atom-gap-${str(props.gap, '4')}`);
    classes.push(`atom-align-${str(props.align, 'stretch')}`);
    classes.push(`atom-justify-${str(props.justify, 'start')}`);
    classes.push(props.wrap === true ? 'atom-stack-wrap' : 'atom-stack-nowrap');
  }
  if (node.component === 'container') {
    // React defaults size to xl; static markup must carry the same cap.
    const size = typeof props.size === 'string' && SAFE_CLASS_VALUE.test(props.size)
      ? props.size
      : 'xl';
    classes.push(`atom-container-${size}`);
    if (props.gutters === false) classes.push('atom-container-no-gutters');
    if (props.center === false) classes.push('atom-container-no-center');
  }
  // React variant/variable defaults (components/ui/*.tsx): the class is
  // always present in React, so static markup must spell it out or the
  // same plan loses its tone/surface/border paint.
  const DEFAULT_VARIANT: Record<string, string> = {
    toast: 'info', badge: 'neutral', card: 'elevated', input: 'standard',
    navbar: 'default', sidebar: 'default', nav: 'default',
    'bottom-nav': 'default',
  };
  const defaultVariant = DEFAULT_VARIANT[node.component];
  if (defaultVariant
    && typeof props.variant !== 'string' && typeof props.variable !== 'string') {
    classes.push(`atom-${node.component}--${defaultVariant}`);
  }
  if (node.component === 'sidebar' && typeof props.size !== 'string') {
    // React Sidebar defaults size to md; the shipped width rule is
    // .atom-sidebar--md, so static markup must spell it out or the
    // sidebar shrinks to its content.
    classes.push('atom-sidebar--md');
  }
  if (node.component === 'sidebar') {
    // Mirror React Sidebar: the dark types paint via
    // .atom-sidebar--type-dark-side / --type-dark-sidebar; without
    // the class a dark sidebar plan is a plain light sidebar.
    const type = typeof props.componentType === 'string' ? props.componentType
      : typeof props.type === 'string' ? props.type : null;
    if (type && SAFE_CLASS_VALUE.test(type)) classes.push(`atom-sidebar--type-${type}`);
  }
  if (node.component === 'modal') {
    // React Modal defaults size to md; the shipped width caps are
    // .atom-modal-sm/md/lg/xl/2xl, so static markup must spell the
    // class out or the panel has no max-width at any size.
    const size = ['sm', 'md', 'lg', 'xl', '2xl'].includes(props.size as string)
      ? (props.size as string)
      : 'md';
    classes.push(`atom-modal-${size}`);
  }
  if (node.component === 'offcanvas') {
    // Mirror React Offcanvas: a fixed panel positioned by placement
    // (explicit, else variant-implied, else right) and sized by size
    // (default md); without these a static drawer is an unpositioned
    // full-width section.
    const variant = typeof props.variant === 'string' ? props.variant
      : typeof props.variable === 'string' ? props.variable : null;
    const placement = ['right', 'left', 'top', 'bottom'].includes(props.placement as string)
      ? (props.placement as string)
      : variant === 'left-nav' ? 'left' : variant === 'bottom-sheet' ? 'bottom' : 'right';
    const size = ['sm', 'md', 'lg', 'full'].includes(props.size as string)
      ? (props.size as string)
      : 'md';
    const placementClasses: Record<string, string> = {
      right: 'atom-u-inset-y-0 atom-u-right-0 atom-u-border-l atom-u-slide-in-from-right',
      left: 'atom-u-inset-y-0 atom-u-left-0 atom-u-border-r atom-u-slide-in-from-left',
      top: 'atom-u-inset-x-0 atom-u-top-0 atom-u-border-b atom-u-slide-in-from-top',
      bottom: 'atom-u-inset-x-0 atom-u-bottom-0 atom-u-border-t atom-u-slide-in-from-bottom',
    };
    const horizontal = placement === 'right' || placement === 'left';
    const sizeClasses: Record<string, string> = horizontal
      ? { sm: 'atom-u-w-72 atom-u-max-w-85vw', md: 'atom-u-w-96 atom-u-max-w-90vw', lg: 'atom-u-w-480px atom-u-max-w-95vw', full: 'atom-u-w-full' }
      : { sm: 'atom-u-h-48 atom-u-max-h-70vh', md: 'atom-u-h-72 atom-u-max-h-80vh', lg: 'atom-u-h-96 atom-u-max-h-90vh', full: 'atom-u-h-full' };
    classes.push(
      'atom-offcanvas-panel', 'atom-u-fixed', 'atom-u-z-50', 'atom-u-flex',
      'atom-u-flex-col', 'atom-u-bg-bg-primary', 'atom-u-border-border-subtle',
      'atom-u-overflow-hidden', 'atom-u-animate-in', 'atom-u-duration-250',
      ...placementClasses[placement].split(' '),
      ...sizeClasses[size].split(' '),
    );
  }
  if (node.component === 'sheet') {
    // Mirror React Sheet: the panel class carries width cap, surface
    // and safe-area padding, and side/bottom picks the dock edge;
    // without them a static sheet is an uncapped plain section.
    const variant = typeof props.variant === 'string' ? props.variant
      : typeof props.variable === 'string' ? props.variable : null;
    const type = typeof props.componentType === 'string' ? props.componentType
      : typeof props.type === 'string' ? props.type : null;
    const side = variant === 'side-detail' || (variant === null && type === 'side-drawer');
    classes.push('atom-sheet-panel', side ? 'atom-sheet-panel-side' : 'atom-sheet-panel-bottom');
  }
  if (node.component === 'avatar') {
    const size = props.size === 'sm' || props.size === 'lg' ? props.size : 'md';
    classes.push(`atom-avatar-${size}`);
  }
  if (node.component === 'rating' || node.component === 'toggle-group') {
    // React defaults size to md and always spells the single-dash
    // class out; without it an explicit sm/lg size is ignored by the
    // shipped CSS in static markup.
    const allowed = node.component === 'rating' ? ['sm', 'md', 'lg'] : ['sm', 'md'];
    const size = allowed.includes(props.size as string) ? (props.size as string) : 'md';
    classes.push(`atom-${node.component}-${size}`);
  }
  if (node.component === 'token-select') {
    // Mirror React TokenSelect trigger metrics (default md); without
    // these an explicit size is silently ignored in static markup.
    const sizeClasses: Record<string, string> = {
      sm: 'atom-u-h-7 atom-u-text-xs atom-u-px-2 atom-u-py-1',
      md: 'atom-u-h-8 atom-u-text-xs atom-u-px-2-5 atom-u-py-1-5',
      lg: 'atom-u-h-10 atom-u-text-sm atom-u-px-3 atom-u-py-2',
    };
    const size = ['sm', 'md', 'lg'].includes(props.size as string)
      ? (props.size as string)
      : 'md';
    classes.push(...sizeClasses[size].split(' '));
  }
  if (node.component === 'separator' && props.orientation !== 'vertical') {
    // React Separator defaults orientation to horizontal; the height/
    // margin rule lives on .atom-separator-horizontal, so a bare
    // .atom-separator hr renders with browser-default borders.
    classes.push('atom-separator-horizontal');
  }
  if (node.component === 'nav') {
    // Mirror React Nav: the variant container (pills/segmented surface,
    // tabs underline row) and orientation are atom-u-* utilities;
    // atom-nav--<variant> alone only defines scoped variables, so a
    // static pills nav had no container paint at all.
    const variant = typeof props.variant === 'string' ? props.variant
      : typeof props.variable === 'string' ? props.variable : 'default';
    classes.push('atom-u-flex',
      props.orientation === 'vertical' ? 'atom-u-flex-col' : 'atom-u-flex-row atom-u-items-center');
    if (variant === 'segmented') {
      classes.push('atom-u-p-1', 'atom-u-rounded-radius', 'atom-u-bg-bg-secondary-80',
        'atom-u-border', 'atom-u-border-border-subtle');
    } else if (variant === 'pills') {
      classes.push('atom-u-p-1-5', 'atom-u-rounded-radius', 'atom-u-bg-bg-secondary-60',
        'atom-u-border', 'atom-u-border-border-subtle', 'atom-u-flex-wrap');
    } else if (variant === 'tabs') {
      classes.push('atom-u-border-b', 'atom-u-border-border-subtle', 'atom-u-gap-6');
    } else {
      classes.push('atom-u-gap-1');
    }
    if (props.fluid === true) classes.push('atom-u-w-full');
    // React Nav size (default md) reaches NavLink text via context;
    // static markup carries the same text scale on the container so
    // plain-text/link children inherit it.
    const size = ['sm', 'md', 'lg'].includes(props.size as string)
      ? (props.size as string) : 'md';
    classes.push(size === 'sm' ? 'atom-u-text-xs'
      : size === 'lg' ? 'atom-u-text-base' : 'atom-u-text-sm');
  }
  if (node.component === 'theme-switcher') {
    // Mirror React ThemeSwitcher trigger metrics (default md); without
    // them an explicit size is silently ignored in static markup.
    const sizeClasses: Record<string, string> = {
      sm: 'atom-u-h-8 atom-u-text-xs',
      md: 'atom-u-h-9 atom-u-text-xs atom-u-sm-text-sm',
      lg: 'atom-u-h-11 atom-u-text-sm',
    };
    const size = ['sm', 'md', 'lg'].includes(props.size as string)
      ? (props.size as string) : 'md';
    classes.push(...sizeClasses[size].split(' '));
  }
  if (node.component === 'navbar') {
    // Mirror React Navbar: sticky positioning, the default bottom
    // border and the surface background are atom-u-* utilities;
    // without them a static sticky navbar neither stuck nor showed
    // its border/surface (only data-* attributes were emitted).
    classes.push(props.sticky === true
      ? 'atom-u-sticky atom-u-top-0 atom-u-z-40'
      : 'atom-u-relative');
    if (props.bordered !== false) {
      classes.push('atom-u-border-b', 'atom-u-border-border-subtle');
    }
    classes.push('atom-u-bg-bg-primary', 'atom-u-w-full', 'atom-u-transition-colors');
  }
  if (node.component === 'split') {
    classes.push(`atom-split-${str(props.ratio, '50-50')}`);
    classes.push(`atom-gap-${str(props.gap, '6')}`);
    classes.push(`atom-align-${str(props.align, 'center')}`);
  }
  return classes.join(' ');
}

export function htmlLayoutStyle(node: CompositionNode): string | null {
  const entries = nodeLayoutCss(node.layout).map(([prop, value]) => `${prop}: ${value}`);
  return entries.length > 0 ? entries.join('; ') : null;
}

/**
 * Screen-reader new-tab warning for static anchors, mirroring the React
 * components' atomLabels(locale).opensInNewTab span. Callers emit it
 * only for a live target="_blank" link (disabled/loading links drop
 * href, so they never open a tab).
 */
export function newTabHint(locale: string | null): string {
  const label = locale === 'en' ? '(opens in new tab)'
    : locale === 'ja' ? '(新しいタブで開く)'
    : '(새 탭에서 열림)';
  return `<span class="atom-sr-only"> ${label}</span>`;
}

export function splitLabels(text: string | null): string[] {
  return splitPlanSlashLabels(text ?? '');
}


/** Everything a per-component HTML renderer needs from renderHtmlNode. */
export interface HtmlNodeContext {
  node: CompositionNode;
  depth: number;
  ctx: HtmlContext;
  indent: string;
  id: string;
  props: Record<string, unknown>;
  text: string | null;
  childNodes: CompositionNode[];
  attrs: string[];
  str: (key: string) => string | null;
  label: string | null;
  helperText: string | null;
  error: string | null;
  fieldId: string | null;
  messageId: string | null;
  describedBy: string | null;
  controlAttrs: () => string[];
  wrapField: (controlLines: string[]) => string[];
  options: () => PlanOption[];
  /** Render child nodes at an explicit depth (media frame / footer). */
  renderChildrenAt: (depth: number) => string[];
}

export function planHeaderComment(plan: CompositionPlan, manifest: AtomManifest, format: 'html' | 'vue'): string[] {
  return [
    `<!-- Generated by \`atomsystem plan --code --format=${format}\` from plan ${planIdForComment(plan.id)} (manifest ${manifest.contentHash.slice(0, 12)}). -->`,
    '<!-- Only registered components/props/tokens; edit the plan, not this file. Link css/atom-ui.css (token variables + .atom-* classes) for styling. -->',
  ];
}

/** Ids the plan itself claims, so generated ids never reuse one. */
function planClaimedIds(node: CompositionNode, into = new Set<string>()): Set<string> {
  if (typeof node.props?.id === 'string' && node.props.id) into.add(node.props.id);
  for (const child of node.children ?? []) planClaimedIds(child, into);
  for (const slot of Object.values(node.slots ?? {})) {
    for (const child of slot) planClaimedIds(child, into);
  }
  return into;
}

/**
 * A local component has no static-markup equivalent: without this, a
 * validated plan's scalar props (price, tone, …) silently vanish and
 * HTML/Vue output is an empty box. Preserve them as data-atom-prop-*
 * for whoever wires the real component, like the data-duration /
 * data-position behavior markers for package components.
 */
export function localPropAttrs(
  node: CompositionNode, ctx: HtmlContext, existing: string[],
): string[] {
  const names = ctx.localProps.get(node.component);
  if (!names) return [];
  const props = node.props ?? {};
  const attrs: string[] = [];
  for (const key of names) {
    if (key.startsWith('aria-') || key.startsWith('data-')) continue;
    const value = props[key];
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue;
    const attr = `data-atom-prop-${key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
    if (existing.some((a) => a.startsWith(`${attr}=`))) continue;
    attrs.push(`${attr}="${escapeJsxAttr(String(value))}"`);
  }
  return attrs;
}

export function htmlContext(plan: CompositionPlan, manifest?: AtomManifest): HtmlContext {
  const localProps = new Map<string, string[]>();
  for (const component of manifest?.components ?? []) {
    if (component.origin === 'local') localProps.set(component.id, component.props ?? []);
  }
  return { fieldSeq: 0, usedIds: planClaimedIds(plan.root), localProps };
}
