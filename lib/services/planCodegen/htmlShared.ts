// Shared HTML/Vue emitter state and class/style helpers.
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import type { PlanOption } from '../../../packages/figma-plugin/src/planOptions';
import { escapeJsxAttr } from './shared';

export const HTML_ELEMENT: Record<string, string> = {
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
  'bottom-nav', 'pagination', 'accordion', 'dropdown-menu',
]);
const SAFE_CLASS_VALUE = /^[a-z0-9][a-z0-9-]*$/i;

export interface HtmlContext { fieldSeq: number }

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
      const cls = key === 'status' ? `atom-status--${value}` : `atom-${node.component}--${value}`;
      if (!classes.includes(cls)) classes.push(cls);
    }
  }
  return classes.join(' ');
}

export function htmlLayoutStyle(node: CompositionNode): string | null {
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

export function splitLabels(text: string | null): string[] {
  return (text ?? '').split('/').map((t) => t.trim()).filter(Boolean);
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
}
