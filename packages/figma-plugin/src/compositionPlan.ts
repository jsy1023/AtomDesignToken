// Pure composition-plan core for conversational design in Figma.
//
// An AI conversation does not draw freeform layers. It emits a structured
// design request (nested nodes naming registered components, props/variants
// and token references), and this module turns that request into a
// validated plan — or rejects it with specific errors. Only manifest
// component ids, registered props/variant/type/status values and known
// token ids survive validation; raw colors/spacing and invented components
// are refused, never silently hardcoded or invented. A small set of safe
// mappings (PascalCase component names, unambiguous synonyms like
// `dialog` -> `modal` from componentAliases.ts — the same table
// `atomsystem add` resolves through — `var(--x)` token refs, case-only
// variant differences) is applied explicitly and reported.
//
// The plan format is deliberately the template format
// (`templates/*.template.json`): a validated plan can be saved as a
// template, and template validation semantics (strict token-reference
// fields, known props/variants) are mirrored here. No Figma or Node APIs:
// `code.ts` is the adapter that instantiates a validated plan.

import {
  figmaComponentSetName,
  isLegacySingleComponentName,
  legacyFigmaNames,
  validateAtomManifest,
  type AtomManifestLike,
  type ValidateAtomManifestOptions,
  type ExistingFigmaComponent,
  type ManifestComponentLike,
} from './manifestSync';
import { resolveComponentAlias } from './componentAliases';
import { layoutTokenTypeMismatch, propTokenTypeMismatch, resolveTokenAlias, tokenSuffixCandidates } from './tokenAliases';
import { didYouMean, nearestName } from './nameSuggestion';
import { decodeAuthoredText, findDuplicateJsonKeys, stripUtf8Bom } from './strictJson';
import {
  isPlanDateString,
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  planHrefSchemeError,
  splitPlanSlashLabels,
  PLAN_OPTIONS_EXAMPLE,
  PLAN_TABS_EXAMPLE,
  PLAN_TABLE_COLUMNS_EXAMPLE,
  PLAN_TABLE_ROWS_EXAMPLE,
  PLAN_FOOTER_COLUMNS_EXAMPLE,
} from './planOptions';

export { nearestName } from './nameSuggestion';
export type { ValidateAtomManifestOptions } from './manifestSync';

export {
  COMPONENT_NAME_ALIASES,
  normalizeComponentNameInput,
  resolveComponentAlias,
} from './componentAliases';
export {
  normalizeTokenRefInput,
  resolveTokenAlias,
  tokenSuffixCandidates,
} from './tokenAliases';

export interface CompositionNode {
  component: string;
  props?: Record<string, string | number | boolean>;
  layout?: Record<string, string>;
  tokenRefs?: string[];
  children?: CompositionNode[];
  slots?: Record<string, CompositionNode[]>;
}

export interface CompositionPlan {
  id: string;
  name: string;
  description?: string;
  layout?: Record<string, string>;
  tokenRefs?: string[];
  root: CompositionNode;
}

export interface CompositionIssue {
  path: string;
  code: string;
  message: string;
  suggestion?: string;
}

export interface CompositionReport {
  ok: boolean;
  errors: CompositionIssue[];
  /** Safe mappings that were applied, so the AI/user can see every rewrite. */
  mappings: CompositionIssue[];
  usedComponents: { id: string; count: number }[];
  usedTokens: string[];
  nodeCount: number;
  manifestContentHash: string | null;
}

export interface CompositionResult {
  plan: CompositionPlan | null;
  report: CompositionReport;
}


// Registered text props (components/ui string / ReactNode-as-text
// surfaces) whose plan spelling is a plain string. Without a dedicated
// branch above, these reached the scalar fallthrough, so a number,
// boolean or null validated and then broke or vanished in codegen.
// Custom-component props outside this set keep the scalar fallthrough,
// since their declared types are not known here.
const PLAN_TEXT_PROPS = new Set([
  'children', 'title', 'description', 'label', 'placeholder', 'trigger',
  'content', 'caption', 'fallback', 'src', 'alt', 'href', 'rel', 'name',
  'id', 'error', 'helperText', 'emptyText', 'loadingText', 'removeLabel',
  'regionLabel', 'pageHrefTemplate', 'active', 'selectedId',
  'aria-label', 'aria-describedby', 'aria-labelledby',
]);
// Display-text props outside PLAN_TEXT_PROPS (their branches already
// enforce strings) that likewise never substitute a token reference.
const PLAN_TOKEN_REF_TEXT_PROPS = new Set([
  ...PLAN_TEXT_PROPS, 'brand', 'copyright', 'separator',
]);
const ATOM_TOKEN_REF_VALUE = /^\s*(?:var\(\s*)?--atom-[a-z0-9-]+/i;

const COMMON_PROPS = [
  'variant',
  'variable',
  'componentType',
  'type',
  'size',
  'status',
  'children',
  'className',
];
// Real `size` prop surfaces differ per component (components/ui): a
// single global list rejected Container/Modal "2xl" and Container/
// Offcanvas "full" while accepting Button "xl" or Card "md", which
// codegen then silently dropped. Components absent here take no size.
export const COMPONENT_SIZES: Record<string, string[]> = {
  avatar: ['sm', 'md', 'lg'],
  button: ['sm', 'md', 'lg'],
  container: ['sm', 'md', 'lg', 'xl', '2xl', 'full'],
  modal: ['sm', 'md', 'lg', 'xl', '2xl'],
  nav: ['sm', 'md', 'lg'],
  offcanvas: ['sm', 'md', 'lg', 'full'],
  rating: ['sm', 'md', 'lg'],
  sidebar: ['sm', 'md', 'lg'],
  'theme-switcher': ['sm', 'md', 'lg'],
  'toggle-group': ['sm', 'md'],
  'token-select': ['sm', 'md', 'lg'],
  // Typography sizes are visual scale names, not sm/md/lg: Heading maps
  // onto the display/heading classes, Text onto lead/body/small/caption.
  heading: ['display-lg', 'display-md', 'display-sm', 'h1', 'h2', 'h3', 'h4'],
  text: ['lead', 'body', 'small', 'caption'],
};
// Same story for `variable`: only these components take a React
// `variable` prop (components/ui). Everywhere else the design axis is
// `variant`; accepting `variable` there validated against the variant
// list, then React codegen silently dropped it while HTML emitted the
// class, so the two codegens disagreed.
export const COMPONENTS_WITH_VARIABLE = new Set([
  'alert', 'badge', 'button', 'card', 'input', 'navbar', 'sheet', 'sidebar',
]);
// Same story for `componentType`/`type`: only these components take a React
// `componentType` prop. The manifest registers types for all 47, but 32
// carry only the generic placeholders below (chart/offcanvas/toast too, and
// sidebar lists default-type beside its real dark types), so accepting them
// validated, then React codegen dropped the prop while HTML emitted a dead
// atom-<id>--default-type class with no shipped CSS rule.
export const COMPONENTS_WITH_COMPONENT_TYPE = new Set([
  'alert', 'badge', 'button', 'card', 'chart', 'container', 'input',
  'layout', 'offcanvas', 'sheet', 'sidebar', 'theme-switcher', 'toast',
  'token-select', 'tree',
]);
export const GENERIC_COMPONENT_TYPES = new Set(['default-type', 'outlined-type']);
// The tables above describe the built-in components. A component
// registered with `atomsystem submit` is scaffolded with real
// variant/variable/componentType/status/size props, so the manifest
// records its axes in `planAxes` and these helpers prefer that record;
// older manifests without it fall back to the built-in tables.
export function componentSupportsVariable(component: ManifestComponentLike): boolean {
  return component.planAxes?.variable ?? COMPONENTS_WITH_VARIABLE.has(component.id);
}
export function componentSupportsComponentType(component: ManifestComponentLike): boolean {
  return component.planAxes?.componentType ?? COMPONENTS_WITH_COMPONENT_TYPE.has(component.id);
}
export function componentPlanSizes(component: ManifestComponentLike): string[] | undefined {
  const sizes = component.planAxes?.sizes ?? COMPONENT_SIZES[component.id];
  return sizes && sizes.length > 0 ? sizes : undefined;
}
const KNOWN_INPUT_TYPES = ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date', 'time', 'datetime-local', 'month', 'week', 'file'];
const KNOWN_BUTTON_TYPES = ['button', 'submit', 'reset'];
const KNOWN_LINK_TARGETS = ['_self', '_blank', '_parent', '_top'];
// Plan spellings that avoid colliding with the design axes: chartType
// (plan `type` is the design type), presence (plan `status` is the
// interaction status), accordion mode (same `type` collision).
const KNOWN_CHART_TYPES = ['line', 'bar', 'area'];
const KNOWN_PRESENCES = ['online', 'offline', 'busy'];
const KNOWN_ACCORDION_MODES = ['single', 'multiple'];
const KNOWN_ORIENTATIONS = ['horizontal', 'vertical'];
const KNOWN_LOCALES = ['ko', 'en', 'ja'];
const KNOWN_DIRS = ['ltr', 'rtl', 'auto'];
const KNOWN_INPUT_MODES = ['none', 'text', 'decimal', 'numeric', 'tel', 'search', 'email', 'url'];
const KNOWN_ENTER_KEY_HINTS = ['enter', 'done', 'go', 'next', 'previous', 'search', 'send'];
const KNOWN_AUTO_CAPITALIZE = ['off', 'none', 'on', 'sentences', 'words', 'characters'];
const KNOWN_AUTO_CORRECT = ['on', 'off'];
// WHATWG autofill field names. autoComplete used to be a free string, so
// a typo ("emial") validated clean and reached the generated screen,
// where browsers ignore unknown autofill tokens — the declared autofill
// silently never happens. Modifier grammar: [section-*] [shipping|
// billing] [home|work|mobile|fax|pager (contact fields only)] field
// [webauthn], or a lone "on"/"off".
const KNOWN_AUTOFILL_FIELDS = [
  'name', 'honorific-prefix', 'given-name', 'additional-name', 'family-name',
  'honorific-suffix', 'nickname', 'username', 'new-password',
  'current-password', 'one-time-code', 'organization-title', 'organization',
  'street-address', 'address-line1', 'address-line2', 'address-line3',
  'address-level4', 'address-level3', 'address-level2', 'address-level1',
  'country', 'country-name', 'postal-code', 'cc-name', 'cc-given-name',
  'cc-additional-name', 'cc-family-name', 'cc-number', 'cc-exp',
  'cc-exp-month', 'cc-exp-year', 'cc-csc', 'cc-type', 'transaction-currency',
  'transaction-amount', 'language', 'bday', 'bday-day', 'bday-month',
  'bday-year', 'sex', 'url', 'photo', 'tel', 'tel-country-code',
  'tel-national', 'tel-area-code', 'tel-local', 'tel-local-prefix',
  'tel-local-suffix', 'tel-extension', 'email', 'impp',
];
const AUTOFILL_CONTACT_TYPES = ['home', 'work', 'mobile', 'fax', 'pager'];
function isAutofillContactField(field: string): boolean {
  return field === 'email' || field === 'impp' || field === 'tel' || field.startsWith('tel-');
}
/** Returns the offending token when `value` is not a valid autofill
 *  token sequence, or null when browsers will honor it. */
function autofillTokenError(value: string): string | null {
  const tokens = value.split(/\s+/).filter(Boolean);
  const lower = tokens.map((t) => t.toLowerCase());
  if (lower.length === 1 && (lower[0] === 'on' || lower[0] === 'off')) return null;
  let i = 0;
  if (lower[i]?.startsWith('section-')) {
    if (lower[i].length === 'section-'.length) return tokens[i];
    i += 1;
  }
  if (lower[i] === 'shipping' || lower[i] === 'billing') i += 1;
  let contactType: string | null = null;
  if (AUTOFILL_CONTACT_TYPES.includes(lower[i] ?? '')) {
    contactType = lower[i];
    i += 1;
  }
  const field = lower[i];
  if (!field || !KNOWN_AUTOFILL_FIELDS.includes(field)) return tokens[i] ?? value;
  if (contactType && !isAutofillContactField(field)) return contactType;
  i += 1;
  if (lower[i] === 'webauthn') i += 1;
  return i === tokens.length ? null : tokens[i];
}
const KNOWN_TOOLTIP_POSITIONS = ['top', 'bottom'];
const KNOWN_OFFCANVAS_PLACEMENTS = ['left', 'right', 'top', 'bottom'];
const KNOWN_LIVE = ['polite', 'assertive', 'off'];
const KNOWN_ARIA_RELEVANT = ['text', 'additions', 'removals', 'all', 'additions removals', 'additions text', 'removals additions', 'removals text', 'text additions', 'text removals'];
const KNOWN_HEADING_LEVELS = ['h1', 'h2', 'h3', 'h4'];
const KNOWN_TEXT_ELEMENTS = ['p', 'span'];
const KNOWN_MEASURES = ['narrow', 'base', 'wide', 'none'];
const KNOWN_TEXT_TONES = ['primary', 'secondary', 'muted', 'inverse'];
const KNOWN_TEXT_ALIGNS = ['start', 'center', 'end'];
const KNOWN_MEDIA_ASPECTS = ['16/9', '4/3', '1/1', '21/9', 'auto'];
const KNOWN_SECTION_SURFACES = ['primary', 'secondary', 'subtle', 'inverse'];
const KNOWN_SECTION_SPACINGS = ['none', 'sm', 'md', 'lg'];
const KNOWN_SPLIT_RATIOS = ['50-50', '40-60', '60-40', '45-55'];
const KNOWN_SPLIT_ALIGNS = ['start', 'center', 'end', 'stretch'];
const KNOWN_SPLIT_GAPS = ['1', '2', '3', '4', '6', '8', '12'];
const KNOWN_STACK_DIRECTIONS = ['vertical', 'horizontal'];
const KNOWN_STACK_JUSTIFIES = ['start', 'center', 'end', 'between', 'around'];
// Semantic wrapper elements for Container/Layout `as`: sectioning,
// landmark and form tags only — interactive/void/script tags would
// break the wrapper contract and must never reach HTML codegen as a
// tag name. `form` is how a plan assembles named/required fields and a
// submit button into a working form; without it the generated
// prototype's submit did nothing and required validation never ran.
// Components that always render their own button/link/form control, so
// they can never sit inside a link surface (see nested-interactive).
// Link surfaces (avatar/badge/card with href), removable badges,
// closable alert/toast and href-carrying breadcrumb/stepper items are
// conditional and checked at the node.
const INTERACTIVE_COMPONENTS = new Set([
  'accordion', 'bottom-nav', 'button', 'calendar', 'checkbox', 'combobox',
  'command-palette', 'date-picker', 'dropdown-menu', 'input', 'modal',
  'offcanvas', 'pagination', 'radio', 'rating', 'select', 'sheet',
  'slider', 'switch', 'tabs', 'textarea', 'theme-switcher',
  'toggle-group', 'token-select', 'tree',
]);
const KNOWN_SEMANTIC_ELEMENTS = ['div', 'section', 'main', 'article', 'aside', 'nav', 'header', 'footer', 'form'];
// BCP 47 shape (language[-subtag...]); full registry lookup is out of
// scope, but free text like "not a lang!" must not reach generated code.
const LANG_PATTERN = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const NODE_KEYS = ['component', 'componentId', 'props', 'layout', 'tokenRefs', 'children', 'slots', 'text'];
/** Top-level keys of a template-shaped request; anything else is dropped
 * by normalization, so validation rejects it instead of ignoring it. */
export const REQUEST_KEYS = ['$schema', 'id', 'name', 'title', 'description', 'layout', 'tokenRefs', 'root'];
export const REQUEST_STRING_KEYS = ['$schema', 'id', 'name', 'title', 'description'];
const LAYOUT_ENUMS: Record<string, string[]> = {
  direction: ['vertical', 'horizontal'],
  align: ['start', 'center', 'end', 'stretch'],
  justify: ['start', 'center', 'end', 'space-between'],
};
/** The only layout token keys codegen (React/HTML/Vue) can emit. Any
 * other *Token key (marginToken, widthToken, a gapsToken typo) used to
 * validate and then be silently dropped from every generated screen. */
export const LAYOUT_TOKEN_KEYS = ['gapToken', 'paddingToken', 'backgroundToken', 'radiusToken'];
export interface FigmaAutoLayoutAlignment {
  primaryAxisAlignItems: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  counterAxisAlignItems: 'MIN' | 'CENTER' | 'MAX';
  /** align: stretch has no counter-axis value; children stretch instead. */
  stretchChildren: boolean;
}

/**
 * Maps validated plan layout align/justify onto Figma auto-layout fields so
 * assembly applies what validation accepted (never silently drops it).
 */
export function figmaAutoLayoutAlignment(
  layout: Record<string, string> | undefined
): FigmaAutoLayoutAlignment {
  const justify = layout?.justify;
  const align = layout?.align;
  return {
    primaryAxisAlignItems:
      justify === 'center'
        ? 'CENTER'
        : justify === 'end'
          ? 'MAX'
          : justify === 'space-between'
            ? 'SPACE_BETWEEN'
            : 'MIN',
    counterAxisAlignItems: align === 'center' ? 'CENTER' : align === 'end' ? 'MAX' : 'MIN',
    stretchChildren: align === 'stretch',
  };
}

export interface FigmaLayoutTokenBinding {
  prop: string;
  tokenId: string;
  /** Figma node fields the token variable binds to ('fills' = background paint). */
  fields: string[];
  resolvedType: 'FLOAT' | 'COLOR';
}

/**
 * Every layout token a validated plan can carry, mapped to the Figma
 * fields assembly must write. Radius used to be missing here entirely,
 * so a rounded card assembled square in Figma while React codegen
 * applied the same plan's radius — and gap/padding/background binds
 * that found no variable were swallowed, leaving default spacing and
 * a transparent background behind a "complete" handoff report. The
 * adapter walks this list and warns per prop it cannot bind.
 */
export function figmaLayoutTokenBindings(
  layout: Record<string, string> | undefined
): FigmaLayoutTokenBinding[] {
  if (!layout) return [];
  const bindings: FigmaLayoutTokenBinding[] = [];
  if (layout.gapToken) {
    bindings.push({ prop: 'gapToken', tokenId: layout.gapToken, fields: ['itemSpacing'], resolvedType: 'FLOAT' });
  }
  if (layout.paddingToken) {
    bindings.push({
      prop: 'paddingToken',
      tokenId: layout.paddingToken,
      fields: ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight'],
      resolvedType: 'FLOAT',
    });
  }
  if (layout.backgroundToken) {
    bindings.push({ prop: 'backgroundToken', tokenId: layout.backgroundToken, fields: ['fills'], resolvedType: 'COLOR' });
  }
  if (layout.radiusToken) {
    bindings.push({
      prop: 'radiusToken',
      tokenId: layout.radiusToken,
      fields: ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'],
      resolvedType: 'FLOAT',
    });
  }
  return bindings;
}

const MAX_DEPTH = 12;
const MAX_NODES = 200;

// Raw design values that must be token references instead.
const RAW_VALUE_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /#[0-9a-fA-F]{3,8}\b/, label: 'hex color' },
  { pattern: /\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\s*\(/i, label: 'raw color function' },
  { pattern: /^-?\d+(?:\.\d+)?(?:px|rem|em|pt|vh|vw|%)$/i, label: 'raw length' },
  { pattern: /\[[^\]]*(?:#|\d+(?:px|rem|em))[^\]]*\]/, label: 'arbitrary-value class' },
];
const STYLE_PROP = /(color|background|fill|stroke|spacing|gap|padding|margin|radius|font|width|height|size|shadow|border)/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function rawValueLabel(value: string): string | null {
  for (const { pattern, label } of RAW_VALUE_PATTERNS) {
    if (pattern.test(value.trim())) return label;
  }
  return null;
}

/**
 * Validates an untrusted design request against a validated manifest.
 * Accepts either a template-shaped request (`{ id, name, layout, root }`)
 * or a bare root node. Returns a normalized plan only when there are no
 * errors; every rejection names the path and what to use instead.
 */
export function validateCompositionRequest(
  request: unknown,
  manifestInput: unknown,
  options?: ValidateAtomManifestOptions
): CompositionResult {
  const errors: CompositionIssue[] = [];
  const mappings: CompositionIssue[] = [];
  const usedComponentCounts = new Map<string, number>();
  const usedTokens = new Set<string>();
  // Node ids are anchor/label targets emitted verbatim by every codegen
  // format; two nodes sharing one ship duplicate id attributes and every
  // #anchor / label for= / aria reference resolves to the first only.
  const seenNodeIds = new Map<string, string>();
  // A form control's name is its submission key, emitted verbatim by
  // codegen; two single-value controls sharing one name in the same
  // form ship a screen where FormData.get(name) can only return the
  // first value and the second field's input is silently lost.
  // Keyed by form + name; checkbox groups, "tags[]" array names, and
  // submit buttons share a name legitimately and are exempt.
  const seenFormNames = new Map<string, { path: string; component: string }>();
  // A submit/reset button only acts through its form owner: nested in an
  // as="form" wrapper, or associated by its `form` prop naming that
  // form's id. Without one the generated screen's primary action is
  // dead (click/Enter do nothing, required validation never runs) yet
  // validation reported success. Collected during the walk and judged
  // after it, since a `form` prop may reference a form declared later.
  const formElementIds = new Set<string>();
  const formActionButtons: Array<{
    path: string;
    buttonType: string;
    formProp: string | null;
    ancestorFormPath: string | null;
  }> = [];
  // Same post-walk judgment for controls: an explicit `form` prop
  // overrides ancestor nesting in the browser, so a typo'd id detaches
  // the control from its form (value omitted, required never checked).
  const formPropControls: Array<{ path: string; component: string; formProp: string }> = [];
  let nodeCount = 0;

  const manifestResult = validateAtomManifest(manifestInput, options);
  if (!manifestResult.ok || !manifestResult.manifest) {
    for (const message of manifestResult.errors) {
      errors.push({ path: 'manifest', code: 'invalid-manifest', message });
    }
    return {
      plan: null,
      report: {
        ok: false,
        errors,
        mappings,
        usedComponents: [],
        usedTokens: [],
        nodeCount: 0,
        manifestContentHash: null,
      },
    };
  }
  const manifest = manifestResult.manifest;
  const byId = new Map(manifest.components.map((c) => [c.id, c]));
  const knownTokens = new Set(manifest.tokens?.ids ?? []);

  const resolveComponent = (
    raw: unknown,
    path: string
  ): ManifestComponentLike | null => {
    if (typeof raw !== 'string' || !raw) {
      errors.push({ path, code: 'missing-component', message: 'node is missing a "component" id' });
      return null;
    }
    const exact = byId.get(raw);
    if (exact) return exact;
    // Safe mappings: PascalCase name, Figma set name, case-only difference.
    const mapped = manifest.components.find(
      (c) =>
        c.id.toLowerCase() === raw.toLowerCase() ||
        c.figma?.componentSetName === raw ||
        figmaComponentSetName(c) === raw ||
        c.name === raw
    );
    // Same alias table `atomsystem add` uses: dialog->modal, tag->badge,
    // dropdownMenu/button.tsx/bottomnav forms. Only resolves when the
    // target is a registered manifest component; reported like any
    // other safe mapping, and the normalized plan carries the id.
    const aliasId = mapped ? null : resolveComponentAlias(raw, byId.keys());
    const resolved = mapped ?? (aliasId ? byId.get(aliasId) : undefined);
    if (resolved) {
      mappings.push({
        path,
        code: 'component-name-mapped',
        message: `component "${raw}" mapped to registered id "${resolved.id}"`,
      });
      return resolved;
    }
    errors.push({
      path,
      code: 'unknown-component',
      message: `unknown component "${raw}"; only registered manifest components may be used`,
      suggestion: didYouMean(raw, manifest.components.map((c) => c.id)) ?? `registered ids include: ${manifest.components.slice(0, 8).map((c) => c.id).join(', ')}, …`,
    });
    return null;
  };

  const resolveToken = (raw: unknown, path: string): string | null => {
    if (typeof raw !== 'string' || !raw) {
      errors.push({
        path,
        code: 'malformed-token-ref',
        message: `malformed token reference ${JSON.stringify(raw)} (expected a CSS variable id like "--atom-space-4")`,
      });
      return null;
    }
    let ref = raw.trim();
    if (!knownTokens.has(ref)) {
      // Same alias table everywhere a token ref is accepted:
      // spacing-4 / color.primary / blue.600 / var(--x) forms that name
      // exactly one registered token map to it and are reported.
      const alias = resolveTokenAlias(ref, knownTokens);
      if (alias) {
        mappings.push({ path, code: 'token-ref-mapped', message: `token ref "${raw}" mapped to "${alias}"` });
        ref = alias;
      }
    }
    if (!ref.startsWith('--')) {
      const label = rawValueLabel(ref);
      const ambiguous = label ? [] : tokenSuffixCandidates(ref, knownTokens);
      errors.push({
        path,
        code: label ? 'raw-value' : 'malformed-token-ref',
        message: label
          ? `raw ${label} "${raw}" is not allowed; reference a registered token instead`
          : `malformed token reference "${raw}" (expected a CSS variable id like "--atom-space-4")`,
        suggestion: ambiguous.length
          ? `"${raw}" is ambiguous; use one of: ${ambiguous.join(', ')}`
          : undefined,
      });
      return null;
    }
    if (!knownTokens.has(ref)) {
      errors.push({ path, code: 'unknown-token', message: `references unknown token "${ref}"`, suggestion: didYouMean(ref, knownTokens) });
      return null;
    }
    usedTokens.add(ref);
    return ref;
  };

  // Props that carry a `var(--atom-*)` value (chart colors, sidebar
  // widths): shape alone let a typo'd or wrong-family atom token
  // validate, then the generated screen painted/sized with an
  // undefined variable and silently reverted. External (non-atom)
  // variables stay legal, like token-select options.
  const validateVarTokenProp = (
    key: string,
    value: string,
    keyPath: string,
    slotType: 'color' | 'length',
  ): boolean => {
    const ref = value.match(/^var\((--[a-z0-9-]+)\)$/i)?.[1];
    if (!ref || !ref.startsWith('--atom-')) return true;
    if (!knownTokens.has(ref)) {
      errors.push({
        path: keyPath,
        code: 'unknown-token',
        message: `prop "${key}" references unknown token "${ref}"`,
        suggestion: didYouMean(ref, knownTokens),
      });
      return false;
    }
    const mismatch = propTokenTypeMismatch(key, ref, slotType);
    if (mismatch) {
      errors.push({ path: keyPath, code: 'prop-token-type-mismatch', message: mismatch });
      return false;
    }
    usedTokens.add(ref);
    return true;
  };

  const resolveEnum = (
    value: unknown,
    known: string[] | undefined,
    path: string,
    label: string,
    componentId: string
  ): string | null => {
    if (typeof value !== 'string') {
      errors.push({ path, code: `invalid-${label}`, message: `${label} must be a string` });
      return null;
    }
    if (!known || known.length === 0) return value;
    if (known.includes(value)) return value;
    const mapped = known.find((k) => k.toLowerCase() === value.toLowerCase());
    if (mapped) {
      mappings.push({
        path,
        code: `${label}-mapped`,
        message: `${label} "${value}" mapped to registered value "${mapped}"`,
      });
      return mapped;
    }
    errors.push({
      path,
      code: `unknown-${label}`,
      message: `${componentId} uses unknown ${label} "${value}" (known: ${known.join(', ')})`,
      suggestion: didYouMean(value, known),
    });
    return null;
  };

  const validateLayout = (
    layout: unknown,
    path: string
  ): Record<string, string> | undefined => {
    if (layout === undefined) return undefined;
    if (!isRecord(layout)) {
      errors.push({ path, code: 'invalid-layout', message: 'layout must be an object' });
      return undefined;
    }
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(layout)) {
      const keyPath = `${path}.${key}`;
      if (LAYOUT_TOKEN_KEYS.includes(key)) {
        const ref = resolveToken(value, keyPath);
        const mismatch = ref ? layoutTokenTypeMismatch(key, ref) : null;
        if (mismatch) {
          errors.push({ path: keyPath, code: 'layout-token-type-mismatch', message: mismatch });
        } else if (ref) out[key] = ref;
      } else if (key.endsWith('Token')) {
        errors.push({
          path: keyPath,
          code: 'unknown-layout-key',
          message: `unknown layout token key "${key}"; generated screens can only carry ${LAYOUT_TOKEN_KEYS.join('/')}, so "${key}" would be silently dropped`,
          suggestion: didYouMean(key, LAYOUT_TOKEN_KEYS) ?? `remove "${key}"`,
        });
      } else if (key in LAYOUT_ENUMS) {
        const resolved = resolveEnum(value, LAYOUT_ENUMS[key], keyPath, key, 'layout');
        if (resolved) out[key] = resolved;
      } else {
        const label = typeof value === 'string' ? rawValueLabel(value) : null;
        errors.push({
          path: keyPath,
          code: label || typeof value === 'number' ? 'raw-value' : 'unknown-layout-key',
          message:
            label || typeof value === 'number'
              ? `raw layout value ${JSON.stringify(value)} is not allowed; use a token reference (e.g. "gapToken": "--atom-space-4")`
              : `unknown layout key "${key}"; use direction/align/justify or ${LAYOUT_TOKEN_KEYS.join('/')}`,
          suggestion: LAYOUT_TOKEN_KEYS.includes(`${key}Token`)
            ? `"${key}Token": "--atom-space-4"`
            : `remove "${key}"`,
        });
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };

  const validateProps = (
    props: unknown,
    component: ManifestComponentLike,
    path: string,
    hasChildNodes = false
  ): Record<string, string | number | boolean> | undefined => {
    const checkRequired = (input: Record<string, unknown>) => {
      for (const required of component.requiredProps ?? []) {
        // A required non-scalar prop (array/callback/object) cannot
        // be carried by a plan; codegen fills a typed placeholder,
        // so omission is the correct plan spelling, not an error.
        if (component.nonScalarProps?.[required]) continue;
        const satisfied = input[required] !== undefined
          || (required === 'children' && hasChildNodes);
        if (!satisfied) {
          errors.push({
            path: `${path}.${required}`,
            code: 'missing-required-prop',
            message: `${component.id} requires prop "${required}" (its source signature declares it without a default); generated code without it does not compile`,
            suggestion: `"${required}": "..."`,
          });
        }
      }
    };
    if (props === undefined) {
      checkRequired({});
      return undefined;
    }
    if (!isRecord(props)) {
      errors.push({ path, code: 'invalid-props', message: 'props must be an object' });
      return undefined;
    }
    checkRequired(props);
    const allowed = new Set(
      component.exactProps || component.partialProps
        ? (component.props ?? [])
        : [...(component.props ?? []), ...COMMON_PROPS]
    );
    const out: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(props)) {
      const keyPath = `${path}.${key}`;
      // data-* hooks (data-testid, analytics) are forwarded by every
      // React component (DataAttrs / native spread), so a plan may set
      // them on any component. Names stay lowercase-hyphenated like
      // real data attributes; data-atom-component is the HTML
      // emitter's own marker and cannot be overridden.
      if (key.startsWith('data-') && !component.exactProps) {
        if (!/^data-[a-z][a-z0-9-]*$/.test(key) || key === 'data-atom-component') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `"${key}" is not a usable data attribute name (lowercase data-*; data-atom-component is reserved)`,
            suggestion: '"data-testid": "save-button"',
          });
        } else if (typeof value === 'string' ? !value : typeof value !== 'number' && typeof value !== 'boolean') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a non-empty string, number or boolean`,
            suggestion: `"${key}": "value"`,
          });
        } else {
          out[key] = value as string | number | boolean;
        }
        continue;
      }
      if (!allowed.has(key)) {
        errors.push({
          path: keyPath,
          code: 'unknown-prop',
          message: `${component.id} uses unknown prop "${key}" (registered: ${[...allowed].join(', ')})`,
          suggestion: didYouMean(key, allowed),
        });
        continue;
      }
      // Any className key is off-system, falsy ones included: 0/false
      // used to slip past this guard into className={0} JSX that does
      // not typecheck, and null/'' were silently kept or dropped.
      if (key === 'className') {
        errors.push({
          path: keyPath,
          code: 'off-system-styling',
          message: 'className styling is off-system in a composition plan; use variant/type/status props and tokenRefs',
        });
        continue;
      }
      if (value !== null && typeof value === 'object') {
        errors.push({ path: keyPath, code: 'invalid-prop-value', message: `prop "${key}" must be a string, number or boolean` });
        continue;
      }
      // A token reference in a text prop is never substituted: the
      // label rendered as the literal "var(--atom-color-primary)",
      // href/src pointed at that literal string, and name/id submitted
      // it, all while validation passed. Token references belong in
      // tokenRefs / layout *Token fields, not in display text.
      if (PLAN_TOKEN_REF_TEXT_PROPS.has(key)
        && typeof value === 'string' && ATOM_TOKEN_REF_VALUE.test(value)) {
        errors.push({
          path: keyPath,
          code: 'invalid-prop-value',
          message: `prop "${key}" is plain text and would render the token reference "${value.trim()}" literally; write the text itself, or put token references in tokenRefs / layout *Token fields`,
          suggestion: `"${key}": "..."`,
        });
        continue;
      }
      // A local component's recorded primitive type is part of its
      // signature: `price: number` given "만원" used to pass plan
      // validation and generate JSX that does not compile, even
      // though the manifest already knew the type. Enforce it here,
      // ahead of the design-axis branches, so a typed local prop
      // named e.g. `variant` is judged by its own signature.
      const nonScalarKind = component.nonScalarProps?.[key];
      if (nonScalarKind) {
        errors.push({
          path: keyPath,
          code: 'invalid-prop-value',
          message: `prop "${key}" is ${nonScalarKind === 'array' ? 'an array' : nonScalarKind === 'callback' ? 'a callback' : nonScalarKind === 'node' ? 'a rendered element' : 'an object'} in ${component.id}'s source signature, so no plan scalar can satisfy it; generated code with ${JSON.stringify(value)} does not compile`,
          suggestion: `remove "${key}" — generated code fills a placeholder to wire in code`,
        });
        continue;
      }
      const declaredOptions = component.propOptions?.[key];
      if (Array.isArray(declaredOptions) && declaredOptions.length > 0) {
        if (!declaredOptions.includes(value as string | number | boolean)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be one of ${declaredOptions.map((o) => JSON.stringify(o)).join(', ')} (${component.id}'s source signature declares a literal union); generated code with ${JSON.stringify(value)} does not compile`,
            suggestion: `"${key}": ${JSON.stringify(declaredOptions[0])}`,
          });
        } else {
          out[key] = value as string | number | boolean;
        }
        continue;
      }
      const declaredType = component.propTypes?.[key];
      const declaredTypes = Array.isArray(declaredType) ? declaredType : declaredType ? [declaredType] : [];
      if (declaredTypes.length > 0
        && declaredTypes.every((t) => t === 'string' || t === 'number' || t === 'boolean')) {
        if (!declaredTypes.includes(typeof value as 'string' | 'number' | 'boolean')
          || (typeof value === 'number' && !Number.isFinite(value))) {
          const first = declaredTypes[0];
          const example = first === 'number' ? '1' : first === 'boolean' ? 'false' : '"..."';
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a ${declaredTypes.join(' or ')} (${component.id}'s source signature declares ${key}: ${declaredTypes.join(' | ')}); generated code with ${JSON.stringify(value)} does not compile`,
            suggestion: `"${key}": ${example}`,
          });
        } else {
          out[key] = value as string | number | boolean;
        }
        continue;
      }
      if (key === 'variant') {
        const resolved = resolveEnum(value, component.variants, keyPath, 'variant', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'variable') {
        if (!componentSupportsVariable(component)) {
          errors.push({
            path: keyPath,
            code: 'unknown-variable',
            message: `${component.id} has no variable prop; use "variant" for its design axis instead of it being silently dropped`,
            suggestion: typeof value === 'string' ? `"variant": ${JSON.stringify(value)}` : undefined,
          });
          continue;
        }
        const resolved = resolveEnum(value, component.variants, keyPath, 'variant', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'componentType' || key === 'type') {
        if (!componentSupportsComponentType(component)
          || (typeof value === 'string' && GENERIC_COMPONENT_TYPES.has(value))) {
          errors.push({
            path: keyPath,
            code: 'unknown-type',
            message: `${component.id} has no usable componentType; remove "${key}" instead of it being silently dropped`,
          });
          continue;
        }
        const resolved = resolveEnum(value, component.types, keyPath, 'type', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'status') {
        // An empty statuses list means the component has no status axis;
        // resolveEnum would pass any string unchecked and codegen would
        // then drop it (React) or emit a stray class (HTML).
        if (!component.statuses || component.statuses.length === 0) {
          errors.push({
            path: keyPath,
            code: 'unknown-status',
            message: `${component.id} has no status prop; remove "status" instead of it being silently dropped`,
          });
          continue;
        }
        const resolved = resolveEnum(value, component.statuses, keyPath, 'status', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'size') {
        const sizes = componentPlanSizes(component);
        if (!sizes) {
          errors.push({
            path: keyPath,
            code: 'unknown-size',
            message: `${component.id} has no size prop; remove "size" instead of it being silently dropped`,
          });
          continue;
        }
        const resolved = resolveEnum(value, sizes, keyPath, 'size', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'options' || key === 'items') {
        // `items` is the same scalar spelling for Accordion
        // ("제목:내용, …"), DropdownMenu/BottomNav/CommandPalette
        // ("edit:수정, …") and Breadcrumb ("홈:/, 프로필" label:href).
        const example = key !== 'items'
          ? component.id === 'token-select'
            ? '--atom-color-primary:Primary, --atom-space-4:Space 4'
            : PLAN_OPTIONS_EXAMPLE
          : component.id === 'breadcrumb'
            ? '홈:/, 설정:/settings, 프로필'
            : component.id === 'accordion'
              ? '제목:내용, 제목2:내용2'
              : component.id === 'bottom-nav'
                ? 'home:홈:/, search:검색:/search'
                : component.id === 'dropdown-menu'
                  ? 'profile:프로필:/profile, logout:로그아웃'
                  : component.id === 'stepper'
                    ? 'cart:장바구니:/cart, pay:결제:/pay, done:완료'
                    : 'home:홈, search:검색';
        const parsed = parsePlanOptions(value, key, example, {
          allowHref: component.id === 'bottom-nav' || component.id === 'dropdown-menu' || component.id === 'stepper' || component.id === 'command-palette',
          allowBadge: component.id === 'bottom-nav',
        });
        if (parsed.error) {
          errors.push({ path: keyPath, code: `invalid-${key}`, message: parsed.error, suggestion: `"${key}": "${example}"` });
        } else if (component.id === 'breadcrumb'
          && parsed.options?.some((o) => o.label !== o.value && planHrefSchemeError(o.label, 'href'))) {
          // Breadcrumb "홈:/" puts the href in the label slot; generated
          // anchors preserve it verbatim, so the scheme allowlist applies
          // here too, not only to the direct href prop.
          const bad = parsed.options.find((o) => o.label !== o.value && planHrefSchemeError(o.label, 'href'))!;
          errors.push({
            path: keyPath,
            code: `invalid-${key}`,
            message: planHrefSchemeError(bad.label, `breadcrumb entry "${bad.value}:${bad.label}"`)!,
            suggestion: `"${key}": "${example}"`,
          });
        } else if (component.id === 'token-select'
          && parsed.options?.some((o) => o.value.startsWith('--atom-') && !knownTokens.has(o.value))) {
          // Token-select entries are token ids: a typo'd --atom-* id
          // generated a picker option whose value is a CSS variable
          // that does not exist, and the hidden field submits the
          // bogus id. External (non-atom) variables stay legal.
          const bad = parsed.options.find((o) => o.value.startsWith('--atom-') && !knownTokens.has(o.value))!;
          errors.push({
            path: keyPath,
            code: 'unknown-token',
            message: `token-select option references unknown token "${bad.value}"`,
            suggestion: didYouMean(bad.value, knownTokens) ?? `"${key}": "${example}"`,
          });
        } else if ((component.id === 'breadcrumb' || component.id === 'token-select') && parsed.options?.some((o) => o.disabled)) {
          // Breadcrumb items and TokenOption have no disabled state;
          // accepting the marker would silently drop it in the
          // generated screen.
          errors.push({
            path: keyPath,
            code: `invalid-${key}`,
            message: `${component.id} ${key} cannot be disabled; remove the "disabled:" prefix`,
            suggestion: `"${key}": "${example}"`,
          });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'data' && (component.id === 'chart' || component.id === 'tree')) {
        // Chart "1월:120, 2월:180", Tree "src > lib, README" — without
        // these the generated screen always received data={[]}.
        const parsed = component.id === 'chart' ? parsePlanChartData(value) : parsePlanTreeData(value);
        if (parsed.error) {
          const example = component.id === 'chart' ? '1월:120, 2월:180' : 'src > lib, README';
          errors.push({ path: keyPath, code: 'invalid-data', message: parsed.error, suggestion: `"data": "${example}"` });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'columns' && component.id === 'footer') {
        // Link groups "제품:기능=/features,가격=/pricing; 회사:소개=/about"
        // — without this the generated footer never carried its columns.
        const parsed = parsePlanFooterColumns(value);
        if (parsed.error) {
          errors.push({ path: keyPath, code: 'invalid-prop-value', message: parsed.error, suggestion: `"columns": "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if ((key === 'brand' || key === 'description' || key === 'copyright') && component.id === 'footer') {
        // Brand block / legal line text: a number or boolean would emit
        // JSX that does not typecheck, an empty string renders nothing.
        if (typeof value !== 'string' || !value.trim()) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a non-empty string`,
            suggestion: key === 'brand' ? '"brand": "AtomSystem"' : key === 'copyright' ? '"copyright": "© 2026 AtomSystem"' : '"description": "토큰에서 컴포넌트까지"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if ((key === 'columns' || key === 'rows') && component.id === 'table') {
        // Parsed together after the loop: whether a row is ragged
        // depends on the columns, which may come after rows in the plan.
        out[key] = value as string;
        continue;
      }
      if (((key === 'striped' || key === 'hoverable') && component.id === 'table')
        || (key === 'circle' && component.id === 'skeleton')
        // Boolean form state: "true" the string used to pass and emit
        // JSX that does not typecheck (readOnly="true") or silently drop
        // in HTML codegen, which checks === true.
        || key === 'readOnly' || key === 'required' || key === 'disabled'
        || key === 'autoFocus' || key === 'loading'
        || key === 'hidden' || key === 'inert'
        || key === 'aria-hidden' || key === 'aria-atomic'
        || ((key === 'aria-expanded' || key === 'aria-pressed') && component.id === 'button')
        || key === 'closeOnBackdrop' || key === 'closeOnEscape' || key === 'showCloseButton'
        || ((key === 'interactive' && component.id === 'card')
          || ((key === 'gutters' || key === 'center') && component.id === 'container')
          || (key === 'fluid' && component.id === 'nav')
          || ((key === 'sticky' || key === 'bordered') && component.id === 'navbar')
          || (key === 'wrap' && component.id === 'stack')
          || (key === 'bordered' && (component.id === 'media' || component.id === 'section'))
          || (key === 'collapsed' && component.id === 'sidebar')
          || (key === 'isIconOnly' && component.id === 'button')
          || ((key === 'showGrid' || key === 'showPoints' || key === 'showLabels' || key === 'showTooltip') && component.id === 'chart')
          || ((key === 'showColorSwatch' || key === 'showVarId' || key === 'showValueBadge') && component.id === 'token-select')
          || (key === 'showModeBadge' && component.id === 'theme-switcher')
          || ((key === 'clearable' && (component.id === 'input' || component.id === 'select' || component.id === 'combobox' || component.id === 'date-picker' || component.id === 'rating' || component.id === 'toggle-group' || component.id === 'textarea' || component.id === 'token-select' || component.id === 'calendar'))
          || (key === 'passwordToggle' && component.id === 'input'))
        || (key === 'autoResize' && component.id === 'textarea'))
        || (key === 'defaultChecked' && (component.id === 'switch' || component.id === 'checkbox'))
        || (key === 'indeterminate' && (component.id === 'progress' || component.id === 'checkbox'))
        || (key === 'removable' && component.id === 'badge')
        || (key === 'showValue' && (component.id === 'progress' || component.id === 'slider'))) {
        if (typeof value !== 'boolean') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be true or false`,
            suggestion: `"${key}": true`,
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'tabIndex') {
        // Only -1 (programmatic focus target) and 0 (scrollable
        // region in natural tab order); positive values hijack the
        // tab order and strings emit JSX that does not typecheck.
        if (value !== -1 && value !== 0) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "tabIndex" must be -1 or 0',
            suggestion: '"tabIndex": 0',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'download' && (component.id === 'button' || component.id === 'card' || component.id === 'badge' || component.id === 'avatar')) {
        // download is boolean (save as-is) or a filename string; any
        // other type would emit JSX that does not typecheck.
        if (typeof value !== 'boolean' && (typeof value !== 'string' || !value.trim())) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "download" must be true or a filename',
            suggestion: '"download": "report.pdf"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'value' && component.id === 'button') {
        // The submitted pair is name=value; a number would emit
        // value={42} JSX and an empty string submits nothing useful.
        if (typeof value !== 'string' || !value) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "value" must be the string submitted with "name"',
            suggestion: '"name": "action", "value": "draft"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'form') {
        // The id of the owning form; a number would emit form={42} JSX
        // that does not typecheck against the string prop.
        if (typeof value !== 'string' || !value) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "form" must be the id of the owning form',
            suggestion: '"form": "order-form"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'aria-controls' && component.id === 'button') {
        // The id of the panel this trigger opens; a number or empty
        // string points at nothing and emits JSX that does not typecheck.
        if (typeof value !== 'string' || !value.trim()) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "aria-controls" must be the id of the controlled panel',
            suggestion: '"aria-controls": "filter-panel"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'aria-haspopup' && component.id === 'button') {
        if (!['true', 'false', 'menu', 'listbox', 'tree', 'grid', 'dialog'].includes(value as string)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "aria-haspopup" must be menu, listbox, tree, grid, dialog, true, or false',
            suggestion: '"aria-haspopup": "dialog"',
          });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'aria-current' && ['button', 'badge', 'card', 'avatar'].includes(component.id)) {
        if (typeof value !== 'boolean'
          && !['page', 'step', 'location', 'date', 'time'].includes(value as string)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "aria-current" must be page, step, location, date, time, true, or false',
            suggestion: '"aria-current": "page"',
          });
        } else {
          out[key] = value as string | boolean;
        }
        continue;
      }
      if (key === 'lang') {
        if (typeof value !== 'string' || !LANG_PATTERN.test(value)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "lang" must be a BCP 47 language tag like "ja" or "ja-JP"',
            suggestion: '"lang": "ja"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'autoComplete') {
        const bad = typeof value === 'string' ? autofillTokenError(value) : String(value);
        if (bad !== null) {
          const near = nearestName(bad, KNOWN_AUTOFILL_FIELDS);
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "autoComplete" ("${String(value)}") is not a known autofill token; browsers ignore it and the declared autofill never happens`,
            suggestion: `"autoComplete": "${near ?? 'email'}"`,
          });
        } else {
          out[key] = (value as string).split(/\s+/).filter(Boolean).join(' ');
        }
        continue;
      }
      if (key === 'chartType' || key === 'presence' || key === 'mode' || key === 'locale'
        || key === 'dir' || key === 'inputMode' || key === 'enterKeyHint'
        || key === 'autoCapitalize' || key === 'autoCorrect'
        || (key === 'position' && component.id === 'tooltip')
        || (key === 'placement' && component.id === 'offcanvas')
        || (key === 'live' && (component.id === 'alert' || component.id === 'toast'))
        || key === 'aria-live' || key === 'aria-relevant'
        || (key === 'orientation' && (component.id === 'separator' || component.id === 'nav'))
        || (key === 'as' && (component.id === 'container' || component.id === 'layout'
          || component.id === 'heading' || component.id === 'text' || component.id === 'eyebrow'))
        || (key === 'measure' && (component.id === 'heading' || component.id === 'text' || component.id === 'eyebrow'))
        || (key === 'tone' && (component.id === 'heading' || component.id === 'text' || component.id === 'eyebrow'))
        || (key === 'align' && (component.id === 'heading' || component.id === 'text' || component.id === 'eyebrow'))
        || (key === 'aspect' && component.id === 'media')
        || (key === 'surface' && component.id === 'section')
        || (key === 'spacing' && component.id === 'section')
        || (key === 'ratio' && component.id === 'split')
        || (key === 'gap' && (component.id === 'split' || component.id === 'grid' || component.id === 'stack'))
        || (key === 'align' && (component.id === 'split' || component.id === 'stack'))
        || (key === 'direction' && component.id === 'stack')
        || (key === 'justify' && component.id === 'stack')) {
        const known = key === 'chartType'
          ? KNOWN_CHART_TYPES
          : key === 'presence'
            ? KNOWN_PRESENCES
            : key === 'locale'
              ? KNOWN_LOCALES
              : key === 'dir'
                ? KNOWN_DIRS
                : key === 'inputMode'
                  ? KNOWN_INPUT_MODES
                  : key === 'enterKeyHint'
                    ? KNOWN_ENTER_KEY_HINTS
                    : key === 'autoCapitalize'
                      ? KNOWN_AUTO_CAPITALIZE
                      : key === 'autoCorrect'
                        ? KNOWN_AUTO_CORRECT
                        : key === 'position'
                          ? KNOWN_TOOLTIP_POSITIONS
                          : key === 'placement'
                            ? KNOWN_OFFCANVAS_PLACEMENTS
                            : key === 'live' || key === 'aria-live'
                              ? KNOWN_LIVE
                              : key === 'aria-relevant'
                                ? KNOWN_ARIA_RELEVANT
                : key === 'orientation'
                  ? KNOWN_ORIENTATIONS
                  : key === 'measure'
                    ? KNOWN_MEASURES
                    : key === 'tone'
                      ? KNOWN_TEXT_TONES
                      : key === 'align'
                        ? (component.id === 'split' || component.id === 'stack' ? KNOWN_SPLIT_ALIGNS : KNOWN_TEXT_ALIGNS)
                        : key === 'aspect'
                          ? KNOWN_MEDIA_ASPECTS
                          : key === 'surface'
                            ? KNOWN_SECTION_SURFACES
                            : key === 'spacing'
                              ? KNOWN_SECTION_SPACINGS
                              : key === 'ratio'
                                ? KNOWN_SPLIT_RATIOS
                                : key === 'direction'
                                  ? KNOWN_STACK_DIRECTIONS
                                  : key === 'justify'
                                    ? KNOWN_STACK_JUSTIFIES
                                    : key === 'gap'
                                      ? KNOWN_SPLIT_GAPS
                                      : key === 'as'
                          ? (component.id === 'heading'
                            ? KNOWN_HEADING_LEVELS
                            : component.id === 'text' || component.id === 'eyebrow'
                              ? KNOWN_TEXT_ELEMENTS
                              : KNOWN_SEMANTIC_ELEMENTS)
                          : KNOWN_ACCORDION_MODES;
        const resolved = resolveEnum(value, known, keyPath, key, component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (
        (key === 'defaultValue' && component.id === 'date-picker')
        || (key === 'selected' && component.id === 'calendar')
        || ((key === 'min' || key === 'max')
          && (component.id === 'calendar' || component.id === 'date-picker'))
      ) {
        if (!isPlanDateString(value)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a real calendar date like "2026-12-25"`,
            suggestion: `"${key}": "2026-12-25"`,
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'disabledDates' && component.id === 'calendar') {
        const dates = typeof value === 'string'
          ? value.split(',').map((d) => d.trim()).filter(Boolean)
          : [];
        if (dates.length === 0 || dates.some((d) => !isPlanDateString(d))) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "disabledDates" must be real calendar dates like "2026-12-13,2026-12-14"',
            suggestion: '"disabledDates": "2026-12-13,2026-12-14"',
          });
        } else {
          out[key] = [...new Set(dates)].join(',');
        }
        continue;
      }
      if (key === 'openIds' && component.id === 'accordion') {
        const ids = typeof value === 'string'
          ? value.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
        if (ids.length === 0 || ids.some((id) => !/^item-\d+$/.test(id))) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "openIds" must name generated item ids like "item-1,item-2"',
            suggestion: '"openIds": "item-1"',
          });
        } else {
          out[key] = [...new Set(ids)].join(',');
        }
        continue;
      }
      if (key === 'defaultExpandedIds' && component.id === 'tree') {
        const ids = typeof value === 'string'
          ? value.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
        if (ids.length === 0) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "defaultExpandedIds" must name tree node ids like "src,docs"',
            suggestion: '"defaultExpandedIds": "src"',
          });
        } else {
          out[key] = [...new Set(ids)].join(',');
        }
        continue;
      }
      if (key === 'persistKey' && component.id === 'theme-switcher') {
        // string | false in React: false opts out of localStorage, a
        // non-empty string names the key. true/''/numbers would emit
        // JSX that does not typecheck or silently re-enable persistence.
        if (value !== false && (typeof value !== 'string' || !value)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "persistKey" must be a non-empty storage key or false',
            suggestion: '"persistKey": false',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if ((key === 'defaultThemeId' || key === 'label') && component.id === 'theme-switcher') {
        if (typeof value !== 'string' || !value) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a non-empty string`,
            suggestion: key === 'label' ? '"label": "테마"' : '"defaultThemeId": "midnight"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'separator' && component.id === 'breadcrumb') {
        // ReactNode in React, a plain divider string in a plan; a number
        // or empty string would emit separator={42} / a missing divider.
        if (typeof value !== 'string' || !value) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "separator" must be a non-empty divider string',
            suggestion: '"separator": "›"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if ((key === 'strokeColor' || key === 'fillColor' || key === 'gridColor')
        && component.id === 'chart') {
        // Token variables only: a raw hex/named color would hardcode a
        // value the theme cannot change, breaking the SSOT rule.
        if (typeof value !== 'string' || !/^var\(--[a-z0-9-]+\)$/i.test(value)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a token variable like "var(--atom-color-primary)"`,
            suggestion: `"${key}": "var(--atom-color-primary)"`,
          });
        } else if (validateVarTokenProp(key, value, keyPath, 'color')) {
          out[key] = value;
        }
        continue;
      }
      if ((key === 'width' || key === 'collapsedWidth') && component.id === 'sidebar') {
        // CSS length strings in React ("20rem", "var(--atom-…)"); a
        // number or free text would emit JSX that does not typecheck
        // or a width the browser silently drops.
        const length = typeof value === 'string'
          ? value.match(/^(\d+(?:\.\d+)?)(px|rem|em|%|vw|ch)$/)
          : null;
        const isVar = typeof value === 'string' && /^var\(--[a-z0-9-]+\)$/i.test(value);
        if ((!length || Number(length[1]) <= 0) && !isVar) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a CSS length like "20rem" or a token variable like "var(--atom-container-sm)"`,
            suggestion: `"${key}": "${key === 'width' ? '20rem' : '4.5rem'}"`,
          });
        } else if (isVar && !validateVarTokenProp(key, value as string, keyPath, 'length')) {
          // Unknown/wrong-family atom token already reported above.
        } else if (key === 'collapsedWidth' && length && typeof props.width === 'string') {
          const expanded = props.width.match(/^(\d+(?:\.\d+)?)(px|rem|em|%|vw|ch)$/);
          if (expanded && expanded[2] === length[2] && Number(length[1]) >= Number(expanded[1])) {
            errors.push({
              path: keyPath,
              code: 'invalid-prop-value',
              message: 'prop "collapsedWidth" must be narrower than "width"',
              suggestion: '"collapsedWidth": "4.5rem"',
            });
          } else {
            out[key] = value as string;
          }
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'spellCheck') {
        // React spellCheck is boolean; the string "false" would emit
        // spellCheck="false" JSX that does not typecheck, and in HTML
        // spellcheck="" (empty) means true — the opposite of the intent.
        if (typeof value !== 'boolean') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "spellCheck" must be true or false',
            suggestion: '"spellCheck": false',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'accept' && component.id === 'input') {
        // accept is a comma list of extensions (.json), MIME types
        // (application/json) or wildcards (image/*); anything else is
        // ignored by the file picker, silently widening the upload.
        const token = /^(\.[A-Za-z0-9]+|[A-Za-z0-9!#$&^_.+-]+\/(\*|[A-Za-z0-9!#$&^_.+-]+))$/;
        const valid = typeof value === 'string' && value.split(',').every((t) => token.test(t.trim()));
        if (!valid) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "accept" must be a comma list of extensions or MIME types',
            suggestion: '"accept": ".json,application/json"',
          });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'multiple' && component.id === 'input') {
        if (typeof value !== 'boolean') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "multiple" must be true or false',
            suggestion: '"multiple": true',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'pattern' && component.id === 'input') {
        // Browsers compile pattern with the v flag and ignore it
        // entirely when it does not parse: a broken pattern would
        // silently drop the constraint from the generated screen.
        let valid = typeof value === 'string' && value.length > 0;
        if (valid) {
          try { new RegExp(value as string, 'v'); } catch { valid = false; }
        }
        if (!valid) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "pattern" must be a valid regular expression',
            suggestion: '"pattern": "[0-9]{6}"',
          });
        } else {
          out[key] = value as string;
        }
        continue;
      }
      if (key === 'cols' && component.id === 'grid') {
        // Grid cols is the registered column-count union, not any
        // number: cols=5 has no atom-grid-cols class and does not
        // typecheck against GridProps.
        if (typeof value !== 'number' || ![1, 2, 3, 4, 6, 12].includes(value)) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "cols" must be one of 1, 2, 3, 4, 6, 12',
            suggestion: '"cols": 3',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'totalPages' || key === 'currentPage' || key === 'current'
        || key === 'value'
        || (key === 'defaultValue' && (component.id === 'slider' || component.id === 'rating'))
        || ((key === 'height' || key === 'width')
          && (component.id === 'chart' || component.id === 'skeleton'))
        // date-picker max is a date string; only these maxes are numbers.
        || (key === 'max' && ['progress', 'slider', 'rating', 'input'].includes(component.id))
        // Calendar/date-picker min is a date string handled above; a min
        // reaching here is the slider's numeric range start. Table rows
        // is the row spelling; only textarea rows/maxLength are numbers.
        || (key === 'min' && (component.id === 'slider' || component.id === 'input'))
        || (key === 'step' && (component.id === 'slider' || component.id === 'input'))
        || ((key === 'rows' || key === 'maxRows') && component.id === 'textarea')
        || ((key === 'maxLength' || key === 'minLength') && (component.id === 'textarea' || component.id === 'input'))
        || (key === 'duration' && component.id === 'toast')) {
        // Numeric content props: a string like "70%" or "열두 개" used to
        // pass validation and emit JSX that does not typecheck.
        const min = key === 'current' || key === 'value' || key === 'defaultValue' || key === 'duration' ? 0 : 1;
        const integer = key !== 'value' && key !== 'max' && key !== 'min' && key !== 'step' && key !== 'duration'
          && !(key === 'defaultValue' && component.id === 'slider');
        // An input's numeric max can be 0 or negative (a temperature
        // ceiling); progress/slider/rating maxes are positive scales.
        const anyNumber = key === 'min' || (key === 'max' && component.id === 'input');
        const invalid = typeof value !== 'number' || !Number.isFinite(value)
          || (anyNumber ? false : key === 'step' ? value <= 0 : value < min)
          || (integer && !Number.isInteger(value));
        if (invalid) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: anyNumber
              ? `prop "${key}" must be a number`
              : key === 'step'
                ? `prop "${key}" must be a number > 0`
                : `prop "${key}" must be a ${integer ? 'whole ' : ''}number >= ${min}`,
            suggestion: `"${key}": ${key === 'defaultValue' ? 3 : key === 'value' ? 70 : key === 'max' ? 100 : key === 'height' || key === 'width' ? 240 : key === 'maxLength' ? 200 : key === 'duration' ? 4000 : key === 'minLength' ? 6 : key === 'rows' ? 5 : key === 'maxRows' ? 8 : key === 'min' ? 0 : key === 'step' ? 1 : 3}`,
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'defaultValue') {
        // Text-like initial value (slider/rating numbers and the
        // date-picker date are handled above): a number would emit
        // defaultValue={42} JSX that does not typecheck.
        if (typeof value !== 'string') {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: 'prop "defaultValue" must be a string',
            suggestion: '"defaultValue": "홍길동"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'inputType') {
        const resolved = resolveEnum(value, KNOWN_INPUT_TYPES, keyPath, 'inputType', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'buttonType') {
        const resolved = resolveEnum(value, KNOWN_BUTTON_TYPES, keyPath, 'buttonType', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'target') {
        const resolved = resolveEnum(value, KNOWN_LINK_TARGETS, keyPath, 'target', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if ((key === 'src' || key === 'alt' || key === 'caption') && component.id === 'media') {
        // Image source / accessible name / caption text: a number or
        // boolean would emit JSX that does not typecheck, and an empty
        // src renders a broken-image frame. Empty alt is the explicit
        // decorative spelling and stays valid.
        if (typeof value !== 'string' || (key !== 'alt' && !value.trim())) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: key === 'alt'
              ? 'prop "alt" must be the image alternative text ("" for decorative)'
              : `prop "${key}" must be a non-empty string`,
            suggestion: key === 'src' ? '"src": "/shots/dashboard.png"' : key === 'alt' ? '"alt": "대시보드 화면"' : '"caption": "실시간 대시보드"',
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (key === 'aria-details' || key === 'aria-errormessage'
        || key === 'aria-roledescription' || key === 'aria-keyshortcuts') {
        // Reference/shortcut strings: a number or empty string would emit
        // JSX that does not typecheck or an aria attribute naming nothing.
        if (typeof value !== 'string' || !value.trim()) {
          errors.push({
            path: keyPath,
            code: 'invalid-prop-value',
            message: `prop "${key}" must be a non-empty string`,
            suggestion: key === 'aria-keyshortcuts' ? '"aria-keyshortcuts": "Alt+K"' : `"${key}": "details-1"`,
          });
        } else {
          out[key] = value;
        }
        continue;
      }
      if (PLAN_TEXT_PROPS.has(key) && typeof value !== 'string') {
        // Text props are plain strings in the plan spelling (the same
        // rule separator/footer brand already had): a number, boolean
        // or null passed validation, then React emitted JSX that does
        // not typecheck (title={123}, href={123}, name={true}) while
        // HTML dropped the value and children={123} rendered empty.
        errors.push({
          path: keyPath,
          code: 'invalid-prop-value',
          message: `prop "${key}" must be a string`,
          suggestion: typeof value === 'number' || typeof value === 'boolean'
            ? `"${key}": "${String(value)}"`
            : `"${key}": "..."`,
        });
        continue;
      }
      if (typeof value === 'string') {
        // Text props keep their literal string ("--my-custom-var" is
        // display text, not a token reference to resolve or reject).
        if (value.startsWith('--') && !PLAN_TOKEN_REF_TEXT_PROPS.has(key)) {
          const ref = resolveToken(value, keyPath);
          if (ref) out[key] = ref;
          continue;
        }
        const label = key !== 'children' && STYLE_PROP.test(key) ? rawValueLabel(value) : null;
        if (label) {
          errors.push({
            path: keyPath,
            code: 'raw-value',
            message: `raw ${label} "${value}" is not allowed; reference a registered token instead`,
          });
          continue;
        }
      }
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        out[key] = value;
      }
    }
    // Calendar/date-picker range coherence: each date can be real on its
    // own while the combination is unusable (inverted range, or a selected
    // day the range/disabled list forbids) — the generated screen would
    // open with its selection disabled.
    if (component.id === 'calendar' || component.id === 'date-picker') {
      const { selected, min, max, disabledDates } = out as Record<string, string | undefined>;
      const defaultValue = component.id === 'date-picker' ? out.defaultValue as string | undefined : undefined;
      if (min && max && min > max) {
        errors.push({
          path: `${path}.max`,
          code: 'invalid-prop-value',
          message: `prop "max" (${max}) is before "min" (${min})`,
          suggestion: `"min": "${max}", "max": "${min}"`,
        });
      }
      if (selected && ((min && selected < min) || (max && selected > max))) {
        errors.push({
          path: `${path}.selected`,
          code: 'invalid-prop-value',
          message: `prop "selected" (${selected}) is outside the min/max range`,
          suggestion: '"selected": "2026-12-25"',
        });
      }
      if (defaultValue && ((min && defaultValue < min) || (max && defaultValue > max))) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: `prop "defaultValue" (${defaultValue}) is outside the min/max range`,
          suggestion: '"defaultValue": "2026-12-25"',
        });
      }
      if (selected && disabledDates?.split(',').includes(selected)) {
        errors.push({
          path: `${path}.selected`,
          code: 'invalid-prop-value',
          message: `prop "selected" (${selected}) is listed in "disabledDates"`,
          suggestion: '"selected": "2026-12-25"',
        });
      }
    }
    // Separator coherence: the component only renders label on a
    // horizontal divider; label + vertical would silently drop the text.
    if (component.id === 'separator' && out.label !== undefined && out.orientation === 'vertical') {
      errors.push({
        path: `${path}.label`,
        code: 'invalid-prop-value',
        message: 'prop "label" only renders on a horizontal separator',
        suggestion: '"orientation": "horizontal"',
      });
    }
    // Media coherence: an image without alt makes screen readers read
    // the file name, so src requires an explicit alt ("" = decorative).
    // alt without src would silently drop in codegen; caption may
    // describe custom-media child nodes instead of an image. src plus
    // child nodes would silently drop the children (React Media renders
    // the img instead), so that combination is rejected.
    if (component.id === 'media') {
      if (out.src !== undefined && out.alt === undefined) {
        errors.push({
          path: `${path}.alt`,
          code: 'invalid-prop-value',
          message: 'prop "alt" is required with "src" (use "" for a decorative image)',
          suggestion: '"alt": "대시보드 화면"',
        });
      }
      if (out.src !== undefined && hasChildNodes) {
        errors.push({
          path: `${path}.src`,
          code: 'invalid-prop-value',
          message: 'prop "src" replaces media child nodes; use one or the other',
          suggestion: 'remove "src" to render the child nodes in the frame',
        });
      }
      for (const key of ['alt', 'caption'] as const) {
        if (out.src === undefined && out[key] !== undefined && !(key === 'caption' && hasChildNodes)) {
          errors.push({
            path: `${path}.${key}`,
            code: 'invalid-prop-value',
            message: `prop "${key}" needs "src" to describe`,
            suggestion: '"src": "/shots/dashboard.png"',
          });
        }
      }
    }
    // Table coherence: columns "이름, 상태" and rows "홍길동, 활성; …"
    // are only meaningful together — a row with more/fewer cells than
    // the columns renders a ragged table.
    if (component.id === 'table' && (out.columns !== undefined || out.rows !== undefined)) {
      const parsed = parsePlanTable(out.columns, out.rows);
      if (parsed.error) {
        errors.push({
          path: `${path}.${parsed.prop}`,
          code: 'invalid-prop-value',
          message: parsed.error,
          suggestion: parsed.prop === 'columns'
            ? `"columns": "${PLAN_TABLE_COLUMNS_EXAMPLE}"`
            : `"rows": "${PLAN_TABLE_ROWS_EXAMPLE}"`,
        });
        delete out[parsed.prop];
      }
    }
    // Tabs coherence: children is the slash-separated label list, and a
    // "disabled:" segment marks an unavailable tab. An empty label or a
    // tablist where every tab is disabled would generate a tab bar the
    // user cannot use (defaultValue would open on a disabled tab).
    if (component.id === 'tabs' && typeof out.children === 'string' && out.children.trim()) {
      const parsed = parsePlanTabLabels(out.children);
      if (parsed.error) {
        errors.push({
          path: `${path}.children`,
          code: 'invalid-prop-value',
          message: parsed.error,
          suggestion: `"children": "${PLAN_TABS_EXAMPLE}"`,
        });
      } else if (typeof out.defaultValue === 'string') {
        // defaultValue names the tab label to open on; a label that is
        // absent or disabled would open on no tab at all.
        const tab = parsed.tabs?.find((t) => t.label === out.defaultValue);
        if (!tab || tab.disabled) {
          errors.push({
            path: `${path}.defaultValue`,
            code: 'invalid-prop-value',
            message: `prop "defaultValue" (${out.defaultValue}) does not name an enabled tab label`,
            suggestion: `"defaultValue": "${parsed.tabs?.find((t) => !t.disabled)?.label ?? '전체'}"`,
          });
        }
      }
    } else if (component.id === 'tabs' && out.defaultValue !== undefined) {
      errors.push({
        path: `${path}.defaultValue`,
        code: 'invalid-prop-value',
        message: 'prop "defaultValue" needs tab labels in "children" to name',
        suggestion: `"children": "${PLAN_TABS_EXAMPLE}"`,
      });
    }
    // Tree coherence: defaultExpandedIds names node ids from `data`;
    // expanding an unknown node or a leaf expands nothing, so the
    // generated screen would start collapsed despite the plan.
    if (component.id === 'tree' && typeof out.defaultExpandedIds === 'string') {
      const parsed = parsePlanTreeData(out.data);
      const expandable = new Set<string>();
      const walk = (nodes: typeof parsed.nodes) => {
        for (const node of nodes ?? []) {
          if (node.children?.length) {
            expandable.add(node.id);
            walk(node.children);
          }
        }
      };
      walk(parsed.nodes);
      const unknown = out.defaultExpandedIds.split(',').filter((id) => !expandable.has(id));
      if (unknown.length > 0) {
        errors.push({
          path: `${path}.defaultExpandedIds`,
          code: 'invalid-prop-value',
          message: `prop "defaultExpandedIds" names node(s) with nothing to expand: ${unknown.join(', ')}`,
          suggestion: `"defaultExpandedIds": "${[...expandable][0] ?? 'src'}"`,
        });
      }
    }
    // Id-reference coherence: selectedId/active/openIds name entries
    // generated from data/items, like defaultExpandedIds above. A
    // reference to a missing or disabled entry validated, then the
    // generated screen silently showed nothing selected/current/open
    // (tree node ids are paths — "src/lib", not "lib").
    if (component.id === 'tree' && typeof out.selectedId === 'string') {
      const parsed = parsePlanTreeData(out.data);
      const byId = new Map<string, boolean>();
      const walk = (nodes: typeof parsed.nodes) => {
        for (const node of nodes ?? []) {
          byId.set(node.id, Boolean(node.disabled));
          walk(node.children ?? null);
        }
      };
      walk(parsed.nodes);
      const disabled = byId.get(out.selectedId);
      if (disabled === undefined || disabled) {
        // "lib" almost always means the node labelled lib — suggest
        // its full path id before falling back to the first node.
        const firstEnabled = [...byId].find(
          ([id, d]) => !d && id.split('/').pop() === out.selectedId,
        )?.[0] ?? [...byId].find(([, d]) => !d)?.[0];
        errors.push({
          path: `${path}.selectedId`,
          code: 'invalid-prop-value',
          message: disabled
            ? `prop "selectedId" ("${out.selectedId}") names a disabled tree node`
            : `prop "selectedId" ("${out.selectedId}") is not a node id in "data" (ids are paths like "src/lib")`,
          suggestion: `"selectedId": "${firstEnabled ?? 'src'}"`,
        });
      }
    }
    if (component.id === 'bottom-nav' && typeof out.active === 'string') {
      const parsed = typeof out.items === 'string'
        ? parsePlanOptions(out.items, 'items', undefined, { allowHref: true, allowBadge: true })
        : null;
      const match = parsed?.options?.find((o) => o.value === out.active);
      if (!match || match.disabled) {
        errors.push({
          path: `${path}.active`,
          code: 'invalid-prop-value',
          message: match
            ? `prop "active" ("${out.active}") names a disabled bottom-nav item`
            : `prop "active" ("${out.active}") is not one of the "items" ids`,
          suggestion: `"active": "${parsed?.options?.find((o) => !o.disabled)?.value ?? 'home'}"`,
        });
      }
    }
    if (component.id === 'accordion' && typeof out.openIds === 'string') {
      const parsed = typeof out.items === 'string'
        ? parsePlanOptions(out.items, 'items')
        : null;
      const options = parsed?.options ?? [];
      const count = options.length;
      const ids = out.openIds.split(',').filter(Boolean);
      // Generated ids are canonical 1-based "item-1".."item-N": a
      // 0-based "item-0" or zero-padded "item-01" names nothing and
      // opened nothing, and a disabled item never opens in React
      // while the HTML <details> spelling opened it — the same plan
      // diverged by format instead of failing validation.
      const unknown = ids.filter((id) => {
        const n = Number(id.slice('item-'.length));
        return id !== `item-${n}` || n < 1 || n > count;
      });
      const disabledIds = ids.filter((id) => {
        const n = Number(id.slice('item-'.length));
        return id === `item-${n}` && options[n - 1]?.disabled;
      });
      const firstEnabled = options.findIndex((o) => !o.disabled);
      if (count === 0 || unknown.length > 0 || disabledIds.length > 0) {
        errors.push({
          path: `${path}.openIds`,
          code: 'invalid-prop-value',
          message: count === 0
            ? 'prop "openIds" needs accordion "items" to name'
            : unknown.length > 0
              ? `prop "openIds" names item(s) that do not exist among the ${count} accordion items (ids are "item-1".."item-${count}"): ${unknown.join(', ')}`
              : `prop "openIds" names disabled accordion item(s): ${disabledIds.join(', ')}`,
          suggestion: count === 0
            ? '"items": "제목:내용, 제목2:내용2", "openIds": "item-1"'
            : `"openIds": "item-${firstEnabled >= 0 ? firstEnabled + 1 : 1}"`,
        });
      } else if (out.mode !== 'multiple' && ids.length > 1) {
        // Single mode (the default) opens only the first id; the rest
        // would silently stay closed in the generated screen.
        errors.push({
          path: `${path}.openIds`,
          code: 'invalid-prop-value',
          message: `prop "openIds" names ${ids.length} items but accordion mode is "single" (only the first opens)`,
          suggestion: '"mode": "multiple"',
        });
      }
    }
    // Numeric coherence: each number can be valid on its own while the
    // combination is unusable — the components clamp silently, so the
    // generated screen would show a different page/value/range than the
    // plan asked for. Defaults match codegen/component defaults
    // (pagination totalPages 5, progress/slider max 100, slider min 0).
    const num = (key: string): number | undefined =>
      typeof out[key] === 'number' ? (out[key] as number) : undefined;
    if (component.id === 'pagination') {
      const totalPages = num('totalPages') ?? 5;
      const currentPage = num('currentPage');
      if (currentPage !== undefined && currentPage > totalPages) {
        errors.push({
          path: `${path}.currentPage`,
          code: 'invalid-prop-value',
          message: `prop "currentPage" (${currentPage}) is beyond "totalPages" (${totalPages})`,
          suggestion: `"currentPage": ${totalPages}`,
        });
      }
      // Page links come from substituting {page}; a template without
      // the placeholder would link every page to the same URL.
      if (out.pageHrefTemplate !== undefined
        && (typeof out.pageHrefTemplate !== 'string' || !out.pageHrefTemplate.includes('{page}'))) {
        errors.push({
          path: `${path}.pageHrefTemplate`,
          code: 'invalid-prop-value',
          message: 'prop "pageHrefTemplate" must contain the "{page}" placeholder',
          suggestion: '"pageHrefTemplate": "/posts?page={page}"',
        });
      }
      if (typeof out.pageHrefTemplate === 'string') {
        const schemeError = planHrefSchemeError(out.pageHrefTemplate, 'prop "pageHrefTemplate"');
        if (schemeError) {
          errors.push({
            path: `${path}.pageHrefTemplate`,
            code: 'invalid-prop-value',
            message: schemeError,
            suggestion: '"pageHrefTemplate": "/posts?page={page}"',
          });
        }
      }
    }
    if (component.id === 'progress') {
      const max = num('max') ?? 100;
      const value = num('value');
      if (value !== undefined && value > max) {
        errors.push({
          path: `${path}.value`,
          code: 'invalid-prop-value',
          message: `prop "value" (${value}) is beyond "max" (${max})`,
          suggestion: `"value": ${max}`,
        });
      }
    }
    if (component.id === 'token-select' && typeof out.defaultValue === 'string'
      && typeof props.options !== 'string'
      && out.defaultValue.startsWith('--atom-') && !knownTokens.has(out.defaultValue)) {
      // Without options there is no option list to match against, so a
      // typo'd token default slipped through: the trigger shows the
      // placeholder while the hidden field submits the invisible id.
      errors.push({
        path: `${path}.defaultValue`,
        code: 'unknown-token',
        message: `prop "defaultValue" references unknown token "${out.defaultValue}"`,
        suggestion: didYouMean(out.defaultValue, knownTokens),
      });
    }
    if (component.id === 'slider') {
      const min = num('min') ?? 0;
      const max = num('max') ?? 100;
      if (min >= max) {
        errors.push({
          path: `${path}.min`,
          code: 'invalid-prop-value',
          message: `prop "min" (${min}) must be below "max" (${max})`,
          suggestion: `"min": ${max - 1}, "max": ${max}`,
        });
      }
    }
    if (component.id === 'input' || component.id === 'textarea') {
      const minLength = num('minLength');
      const maxLength = num('maxLength');
      if (minLength !== undefined && maxLength !== undefined && minLength > maxLength) {
        errors.push({
          path: `${path}.minLength`,
          code: 'invalid-prop-value',
          message: `prop "minLength" (${minLength}) is beyond "maxLength" (${maxLength})`,
          suggestion: `"minLength": ${maxLength}`,
        });
      }
    }
    if (component.id === 'textarea') {
      // maxRows caps auto-resize growth and implies autoResize in the
      // component; a cap below the rows floor (default 2) or an explicit
      // autoResize=false would generate a field that ignores the plan.
      const rows = num('rows') ?? 2;
      const maxRows = num('maxRows');
      if (maxRows !== undefined && maxRows < rows) {
        errors.push({
          path: `${path}.maxRows`,
          code: 'invalid-prop-value',
          message: `prop "maxRows" (${maxRows}) is below the "rows" floor (${rows})`,
          suggestion: `"maxRows": ${rows}`,
        });
      }
      if (maxRows !== undefined && out.autoResize === false) {
        errors.push({
          path: `${path}.autoResize`,
          code: 'invalid-prop-value',
          message: 'prop "autoResize" cannot be false when "maxRows" is set (maxRows implies auto-resize)',
          suggestion: '"autoResize": true',
        });
      }
    }
    if (typeof out.href === 'string') {
      // Link button/card/badge/avatar: generated HTML/Vue anchors carry
      // href verbatim, so executable schemes are refused at the gate.
      const schemeError = planHrefSchemeError(out.href, 'prop "href"');
      if (schemeError) {
        errors.push({
          path: `${path}.href`,
          code: 'invalid-prop-value',
          message: schemeError,
          suggestion: '"href": "/guide"',
        });
      }
    }
    if (component.id === 'button' || component.id === 'card' || component.id === 'badge' || component.id === 'avatar') {
      // A link CTA / link card / link badge / link avatar renders an anchor: form-submission props
      // would be silently dropped, and target/rel without href navigate
      // nowhere.
      if (out.href !== undefined) {
        if (out.buttonType !== undefined && out.buttonType !== 'button') {
          errors.push({
            path: `${path}.buttonType`,
            code: 'invalid-prop-value',
            message: 'prop "buttonType" cannot combine with "href"; a link button does not submit a form',
            suggestion: '"href": "/guide"',
          });
        }
        for (const key of ['name', 'value', 'form'] as const) {
          if (out[key] !== undefined) {
            errors.push({
              path: `${path}.${key}`,
              code: 'invalid-prop-value',
              message: `prop "${key}" cannot combine with "href"; a link button does not submit a form`,
              suggestion: '"href": "/guide"',
            });
          }
        }
      } else {
        if (out.value !== undefined && out.name === undefined) {
          errors.push({
            path: `${path}.value`,
            code: 'invalid-prop-value',
            message: 'prop "value" requires "name"; only the name=value pair is submitted',
            suggestion: '"name": "action", "value": "draft"',
          });
        }

        for (const key of ['target', 'rel', 'download'] as const) {
          if (out[key] !== undefined) {
            errors.push({
              path: `${path}.${key}`,
              code: 'invalid-prop-value',
              message: `prop "${key}" requires "href"`,
              suggestion: '"href": "/guide", "target": "_blank"',
            });
          }
        }
      }
    }
    if (component.id === 'badge' && out.removeLabel !== undefined && out.removable !== true) {
      // removeLabel names a button that only exists on a removable chip;
      // without removable it would silently vanish from the screen.
      errors.push({
        path: `${path}.removeLabel`,
        code: 'invalid-prop-value',
        message: 'prop "removeLabel" requires "removable": true',
        suggestion: '"removable": true, "removeLabel": "React 제거"',
      });
    }
    if (component.id === 'input') {
      const min = num('min');
      const max = num('max');
      if (min !== undefined && max !== undefined && min > max) {
        errors.push({
          path: `${path}.min`,
          code: 'invalid-prop-value',
          message: `prop "min" (${min}) is beyond "max" (${max})`,
          suggestion: `"min": ${max}, "max": ${max}`,
        });
      }
    }
    if (component.id === 'input') {
      // accept/multiple only mean something on a file picker, and a file
      // input's value cannot be preset (browsers forbid it for security):
      // either combination would generate a screen that ignores the plan.
      const isFile = out.inputType === 'file';
      for (const key of ['accept', 'multiple'] as const) {
        if (out[key] !== undefined && !isFile) {
          errors.push({
            path: `${path}.${key}`,
            code: 'invalid-prop-value',
            message: `prop "${key}" requires "inputType": "file"`,
            suggestion: '"inputType": "file"',
          });
        }
      }
      // Trailing actions only render on the types they act on: a
      // passwordToggle on a text field (or clearable on a file picker)
      // would silently vanish from the generated screen.
      if (out.passwordToggle === true && out.inputType !== 'password') {
        errors.push({
          path: `${path}.passwordToggle`,
          code: 'invalid-prop-value',
          message: 'prop "passwordToggle" requires "inputType": "password"',
          suggestion: '"inputType": "password", "passwordToggle": true',
        });
      }
      const CLEARABLE_INPUT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'password', 'number'];
      if (out.clearable === true && component.id === 'input'
        && !CLEARABLE_INPUT_TYPES.includes((out.inputType as string | undefined) ?? 'text')) {
        errors.push({
          path: `${path}.clearable`,
          code: 'invalid-prop-value',
          message: `prop "clearable" does not apply to a "${String(out.inputType)}" input`,
          suggestion: '"inputType": "search", "clearable": true',
        });
      }
      if (isFile && out.defaultValue !== undefined) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: 'a file input cannot preset "defaultValue"; the user picks the file',
          suggestion: '"inputType": "file", "accept": ".json"',
        });
      }
      // Constraint applicability: browsers ignore pattern/minLength/
      // maxLength outside text-like types and numeric min/max outside
      // number (a date input's min is a date string, which the plan's
      // numeric spelling cannot express — date-picker owns that), so
      // a guest count declaring pattern/maxLength or a name declaring
      // min/max validated clean and enforced neither. step also
      // applies to the date/time types, where it is numeric.
      const inputType = (out.inputType as string | undefined) ?? 'text';
      const TEXT_CONSTRAINT_TYPES = ['text', 'search', 'url', 'tel', 'email', 'password'];
      for (const key of ['pattern', 'minLength', 'maxLength'] as const) {
        if (out[key] !== undefined && !TEXT_CONSTRAINT_TYPES.includes(inputType)) {
          errors.push({
            path: `${path}.${key}`,
            code: 'invalid-prop-value',
            message: `prop "${key}" does not apply to a "${inputType}" input; browsers ignore it and the declared constraint never happens`,
            suggestion: inputType === 'number'
              ? '"inputType": "number", "min": 1, "max": 4'
              : `"inputType": "text", "${key}": ${key === 'pattern' ? '"[0-9]{6}"' : '6'}`,
          });
        }
      }
      for (const key of ['min', 'max'] as const) {
        if (out[key] !== undefined && inputType !== 'number') {
          errors.push({
            path: `${path}.${key}`,
            code: 'invalid-prop-value',
            message: `prop "${key}" does not apply to a "${inputType}" input; browsers ignore it and the declared bound never happens`,
            suggestion: inputType === 'date'
              ? 'use "date-picker" with "min"/"max" date strings for a bounded date'
              : '"inputType": "number", "min": 1, "max": 4',
          });
        }
      }
      const STEP_TYPES = ['number', 'date', 'month', 'week', 'time', 'datetime-local'];
      if (out.step !== undefined && !STEP_TYPES.includes(inputType)) {
        errors.push({
          path: `${path}.step`,
          code: 'invalid-prop-value',
          message: `prop "step" does not apply to a "${inputType}" input; browsers ignore it and the declared step never happens`,
          suggestion: '"inputType": "number", "step": 1',
        });
      }
    }
    // Initial-value coherence: a default naming no option (or a
    // disabled one) selects nothing, and an out-of-range numeric
    // default is clamped — either way the generated screen differs
    // from the plan. Combobox belongs here too: typing only filters
    // its listbox and a half-typed query is discarded on blur, so a
    // default naming no option renders an empty input while the
    // hidden form field still submits that invisible value. Its ''
    // default is the deliberate no-selection state (clear fires
    // onChange('')) and stays valid.
    if (['select', 'radio', 'toggle-group', 'token-select', 'combobox'].includes(component.id)
      && typeof out.defaultValue === 'string' && typeof out.options === 'string'
      && !(component.id === 'combobox' && out.defaultValue === '')) {
      const parsed = parsePlanOptions(out.options, 'options');
      const match = parsed.options?.find((o) => o.value === out.defaultValue);
      if (!match || match.disabled) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: match
            ? `prop "defaultValue" ("${out.defaultValue}") names a disabled option`
            : `prop "defaultValue" ("${out.defaultValue}") is not one of the "options" values`,
          suggestion: `"defaultValue": "${parsed.options?.find((o) => !o.disabled)?.value ?? ''}"`,
        });
      }
    }
    if (component.id === 'slider') {
      const min = num('min') ?? 0;
      const max = num('max') ?? 100;
      const step = num('step') ?? 1;
      const defaultValue = num('defaultValue');
      if (defaultValue !== undefined && (defaultValue < min || defaultValue > max)) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: `prop "defaultValue" (${defaultValue}) is outside the min/max range (${min}-${max})`,
          suggestion: `"defaultValue": ${Math.min(Math.max(defaultValue, min), max)}`,
        });
      } else if (defaultValue !== undefined && step > 0
        && Math.abs((defaultValue - min) / step - Math.round((defaultValue - min) / step)) > 1e-9) {
        // The native range input snaps an off-grid value to the nearest
        // step (5 -> 6 at step 3; even max 10 -> 9), while the Slider
        // value display keeps showing the planned number — the screen
        // would show one value and submit another.
        const snapped = min + Math.min(
          Math.round((defaultValue - min) / step),
          Math.floor((max - min) / step),
        ) * step;
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: `prop "defaultValue" (${defaultValue}) is not on the "step" (${step}) grid from ${min}; the range input would snap it to ${snapped}`,
          suggestion: `"defaultValue": ${snapped}`,
        });
      }
    }
    if (component.id === 'rating') {
      const max = num('max') ?? 5;
      const defaultValue = num('defaultValue');
      if (defaultValue !== undefined && defaultValue > max) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: `prop "defaultValue" (${defaultValue}) is beyond "max" (${max})`,
          suggestion: `"defaultValue": ${max}`,
        });
      }
    }
    // Text/number initial-value coherence: choice, date-picker and
    // slider defaults are range-checked above, but an input/textarea
    // preset breaking its own declared constraints (guest count "9"
    // over max 4, a name longer than maxLength, a date input preset
    // to "2026-02-30") validated clean — the generated screen opened
    // already invalid, or silently empty after browser sanitization.
    // An empty default is the deliberate no-value state and is exempt.
    if ((component.id === 'input' || component.id === 'textarea')
      && typeof out.defaultValue === 'string' && out.defaultValue !== '') {
      const value = out.defaultValue;
      const fail = (message: string, suggestion: string) => errors.push({
        path: `${path}.defaultValue`, code: 'invalid-prop-value', message, suggestion,
      });
      const minLength = num('minLength');
      const maxLength = num('maxLength');
      if (maxLength !== undefined && value.length > maxLength) {
        fail(`prop "defaultValue" is ${value.length} characters, beyond "maxLength" (${maxLength})`,
          `"maxLength": ${value.length}`);
      } else if (minLength !== undefined && value.length < minLength) {
        fail(`prop "defaultValue" is ${value.length} characters, below "minLength" (${minLength})`,
          `"minLength": ${value.length}`);
      }
      if (component.id === 'input') {
        const inputType = (out.inputType as string | undefined) ?? 'text';
        if (typeof out.pattern === 'string') {
          let regex: RegExp | null = null;
          try { regex = new RegExp(`^(?:${out.pattern})$`, 'v'); } catch {
            try { regex = new RegExp(`^(?:${out.pattern})$`, 'u'); } catch { regex = null; }
          }
          if (!regex) {
            errors.push({
              path: `${path}.pattern`, code: 'invalid-prop-value',
              message: `prop "pattern" ("${out.pattern}") is not a valid regular expression; browsers ignore it`,
              suggestion: '"pattern": "[0-9]{3}-[0-9]{4}"',
            });
          } else if (!regex.test(value)) {
            fail(`prop "defaultValue" ("${value}") does not match "pattern" ("${out.pattern}")`,
              '"defaultValue": "010-1234"');
          }
        }
        if (inputType === 'number') {
          const numeric = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())
            ? Number(value) : NaN;
          const min = num('min');
          const max = num('max');
          const step = num('step');
          if (!Number.isFinite(numeric)) {
            fail(`prop "defaultValue" ("${value}") is not a number for inputType "number"`,
              '"defaultValue": "2"');
          } else if ((min !== undefined && numeric < min) || (max !== undefined && numeric > max)) {
            fail(`prop "defaultValue" (${numeric}) is outside the min/max range (${min ?? '-∞'}-${max ?? '∞'})`,
              `"defaultValue": "${Math.min(Math.max(numeric, min ?? numeric), max ?? numeric)}"`);
          } else if (step !== undefined
            && Math.abs((numeric - (min ?? 0)) / step - Math.round((numeric - (min ?? 0)) / step)) > 1e-9) {
            fail(`prop "defaultValue" (${numeric}) is not on the "step" (${step}) grid from ${min ?? 0}`,
              `"defaultValue": "${(min ?? 0) + Math.round((numeric - (min ?? 0)) / step) * step}"`);
          }
        } else if (inputType === 'email'
          && !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(value)) {
          fail(`prop "defaultValue" ("${value}") is not an email address for inputType "email"`,
            '"defaultValue": "a@example.com"');
        } else if (inputType === 'url') {
          // No URL global in the Figma plugin sandbox (and its tsconfig
          // has no DOM lib): an absolute URL is a scheme plus a
          // non-empty, space-free rest; '//' forms need a host.
          const ok = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?:\/\/[^\s/?#]+[^\s]*|[^\s/][^\s]*)$/.test(value);
          if (!ok) {
            fail(`prop "defaultValue" ("${value}") is not an absolute URL for inputType "url"`,
              '"defaultValue": "https://example.com"');
          }
        } else if (inputType === 'date' && !isPlanDateString(value)) {
          fail(`prop "defaultValue" ("${value}") is not a real calendar date for inputType "date"`,
            '"defaultValue": "2026-12-25"');
        } else if (inputType === 'time'
          && !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(value)) {
          fail(`prop "defaultValue" ("${value}") is not a clock time for inputType "time"`,
            '"defaultValue": "10:00"');
        } else if (inputType === 'datetime-local') {
          const [date, time] = value.split('T');
          if (!isPlanDateString(date ?? '')
            || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(time ?? '')) {
            fail(`prop "defaultValue" ("${value}") is not a date-time for inputType "datetime-local"`,
              '"defaultValue": "2026-12-25T10:00"');
          }
        } else if (inputType === 'month' && !/^\d{4,}-(?:0[1-9]|1[0-2])$/.test(value)) {
          fail(`prop "defaultValue" ("${value}") is not a month for inputType "month"`,
            '"defaultValue": "2026-12"');
        } else if (inputType === 'week') {
          const match = /^(\d{4,})-W(\d{2})$/.exec(value);
          // ISO years have 53 weeks only when Jan 1 is Thursday, or a
          // leap year starting Wednesday; otherwise W53 sanitizes away.
          const weeksInYear = (year: number) => {
            const jan1 = new Date(Date.UTC(year, 0, 1)).getUTCDay();
            const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
            return jan1 === 4 || (leap && jan1 === 3) ? 53 : 52;
          };
          if (!match || Number(match[2]) < 1 || Number(match[2]) > weeksInYear(Number(match[1]))) {
            fail(`prop "defaultValue" ("${value}") is not a week for inputType "week"`,
              '"defaultValue": "2026-W52"');
          }
        }
      }
    }
    if (component.id === 'stepper') {
      const current = num('current');
      const items = typeof out.items === 'string'
        ? parsePlanOptions(out.items, 'items', undefined, { allowHref: true }).options
        : null;
      const steps = items
        ? items.length
        : typeof out.children === 'string'
          ? splitPlanSlashLabels(out.children).length
          : 0;
      // current === steps.length means every step is done (component doc).
      if (current !== undefined && steps > 0 && current > steps) {
        errors.push({
          path: `${path}.current`,
          code: 'invalid-prop-value',
          message: `prop "current" (${current}) is beyond the ${steps} steps in "${items ? 'items' : 'children'}"`,
          suggestion: `"current": ${steps}`,
        });
      }
    }
    // `type`/`componentType` and `variant`/`variable` are two spellings of
    // one design axis. Naming different values in both validated, then
    // React codegen dropped one spelling while HTML emitted both classes
    // (CSS order decided), so the generated screens disagreed. Reject the
    // conflict; a matching alias is normalized to the canonical spelling.
    for (const [alias, canonical, code] of [
      ['type', 'componentType', 'conflicting-type'],
      ['variable', 'variant', 'conflicting-variant'],
    ] as const) {
      if (out[alias] === undefined || out[canonical] === undefined) continue;
      if (out[alias] !== out[canonical]) {
        errors.push({
          path: `${path}.${alias}`,
          code,
          message: `"${alias}" (${JSON.stringify(out[alias])}) and "${canonical}" (${JSON.stringify(out[canonical])}) name different values for the same design axis; keep only "${canonical}"`,
          suggestion: `remove "${alias}"`,
        });
      } else {
        delete out[alias];
        mappings.push({
          path: `${path}.${alias}`,
          code: 'axis-alias',
          message: `"${alias}" duplicates "${canonical}" (${JSON.stringify(out[canonical])}); normalized to "${canonical}" only`,
        });
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };

  const visit = (
    node: unknown, path: string, depth: number,
    ancestorBlockedBy: 'hidden' | 'inert' | null = null,
    ancestorFormPath: string | null = null,
    ancestorLinkPath: string | null = null,
  ): CompositionNode | null => {
    nodeCount++;
    if (nodeCount > MAX_NODES) {
      if (nodeCount === MAX_NODES + 1) {
        errors.push({ path, code: 'plan-too-large', message: `plan exceeds ${MAX_NODES} nodes` });
      }
      return null;
    }
    if (depth > MAX_DEPTH) {
      errors.push({ path, code: 'plan-too-deep', message: `plan nesting exceeds ${MAX_DEPTH} levels` });
      return null;
    }
    if (!isRecord(node)) {
      errors.push({ path, code: 'invalid-node', message: 'node must be an object with a "component" id' });
      return null;
    }
    for (const key of Object.keys(node)) {
      if (!NODE_KEYS.includes(key)) {
        errors.push({
          path: `${path}.${key}`,
          code: 'unknown-node-key',
          message: `unknown node key "${key}"; a plan node is component/props/layout/tokenRefs/children/slots only (no freeform style or layers)`,
        });
      }
    }
    const component = resolveComponent(node.component ?? node.componentId, path);
    if (!component) return null;
    // componentId is only an alias for component: naming a different
    // component there must not be silently ignored (component wins today).
    if (node.component !== undefined && node.componentId !== undefined) {
      const alias = resolveComponent(node.componentId, `${path}.componentId`);
      if (alias && alias.id !== component.id) {
        errors.push({
          path: `${path}.componentId`,
          code: 'conflicting-component-id',
          message: `"component" is "${component.id}" but "componentId" names "${alias.id}"; keep only one`,
          suggestion: `remove "componentId", or set "component": "${alias.id}"`,
        });
      }
    }
    // text is an alias for props.children: a non-string value, or text
    // next to an explicit props.children, was silently dropped before.
    if (node.text !== undefined && typeof node.text !== 'string') {
      errors.push({
        path: `${path}.text`,
        code: 'invalid-text',
        message: 'node "text" must be a string (it maps to props.children)',
        suggestion: '"text": "라벨"',
      });
    } else if (
      typeof node.text === 'string' && isRecord(node.props) &&
      node.props.children !== undefined
    ) {
      errors.push({
        path: `${path}.text`,
        code: 'conflicting-text',
        message: 'node "text" and props.children both set the label; keep only one',
        suggestion: 'remove "text", or remove props.children',
      });
    }
    usedComponentCounts.set(component.id, (usedComponentCounts.get(component.id) ?? 0) + 1);

    const propsInput = isRecord(node.props) ? { ...node.props } : node.props;
    if (typeof node.text === 'string' && isRecord(propsInput ?? {})) {
      const merged = { ...(propsInput as Record<string, unknown>) };
      if (merged.children === undefined) {
        merged.children = node.text;
        mappings.push({ path, code: 'text-mapped', message: 'node "text" mapped to props.children' });
      }
      return finishNode(component, merged, node, path, depth, ancestorBlockedBy, ancestorFormPath, ancestorLinkPath);
    }
    return finishNode(component, propsInput, node, path, depth, ancestorBlockedBy, ancestorFormPath, ancestorLinkPath);
  };

  const finishNode = (
    component: ManifestComponentLike,
    propsInput: unknown,
    node: Record<string, unknown>,
    path: string,
    depth: number,
    ancestorBlockedBy: 'hidden' | 'inert' | null,
    ancestorFormPath: string | null,
    ancestorLinkPath: string | null,
  ): CompositionNode => {
    const out: CompositionNode = { component: component.id };
    const props = validateProps(
      propsInput, component, `${path}.props`,
      (Array.isArray(node.children) && node.children.length > 0) ||
        (isRecord(node.slots) && Object.values(node.slots).some((v) => Array.isArray(v) && v.length > 0)),
    );
    if (props) out.props = props;
    if (props && typeof props.id === 'string' && props.id) {
      const idPath = `${path}.props.id`;
      const firstUse = seenNodeIds.get(props.id);
      if (firstUse) {
        errors.push({
          path: idPath,
          code: 'duplicate-id',
          message: `duplicate id "${props.id}"; already used at ${firstUse} — ids are anchor/label targets and must be unique in the plan`,
          suggestion: `rename one of them, e.g. "${props.id}-2"`,
        });
      } else {
        seenNodeIds.set(props.id, idPath);
      }
      // Derived elements claim ids of their own: a field with
      // error/helperText emits "<id>-message" for its message element
      // (HTML/Vue codegen, React form controls), and a token-select
      // with options emits "<id>-options" for its datalist. Reserve
      // both so no other node can claim the same id.
      const derivedIds: Array<[string, string]> = [];
      if (typeof props.error === 'string' || typeof props.helperText === 'string') {
        derivedIds.push([`${props.id}-message`, 'field message element']);
      }
      if (component.id === 'token-select' && typeof props.options === 'string' && props.options) {
        derivedIds.push([`${props.id}-options`, 'token datalist']);
      }
      // React Checkbox derives "<id>-description" / "<id>-error"
      // elements (HTML/Vue emit the description too); reserve both.
      if (component.id === 'checkbox' && typeof props.description === 'string' && props.description) {
        derivedIds.push([`${props.id}-description`, 'checkbox description element']);
      }
      if (component.id === 'checkbox' && typeof props.error === 'string' && props.error) {
        derivedIds.push([`${props.id}-error`, 'checkbox error element']);
      }
      for (const [derivedId, what] of derivedIds) {
        const derivedFirstUse = seenNodeIds.get(derivedId);
        if (derivedFirstUse && derivedFirstUse !== idPath) {
          errors.push({
            path: idPath,
            code: 'duplicate-id',
            message: `duplicate id "${derivedId}"; the ${what} for "${props.id}" claims it, but it is already used at ${derivedFirstUse}`,
            suggestion: `rename the node at ${derivedFirstUse}`,
          });
        } else if (!derivedFirstUse) {
          seenNodeIds.set(derivedId, idPath);
        }
      }
    }
    const isFormElement =
      props?.as === 'form' && (component.id === 'container' || component.id === 'layout');
    if (isFormElement && props && typeof props.id === 'string' && props.id) {
      formElementIds.add(props.id);
    }
    if (
      props && typeof props.form === 'string' && props.form &&
      !(component.id === 'button' && (props.buttonType === 'submit' || props.buttonType === 'reset'))
    ) {
      formPropControls.push({ path, component: component.id, formProp: props.form });
    }
    if (
      component.id === 'button' && props &&
      (props.buttonType === 'submit' || props.buttonType === 'reset')
    ) {
      formActionButtons.push({
        path,
        buttonType: props.buttonType,
        formProp: typeof props.form === 'string' && props.form ? props.form : null,
        ancestorFormPath,
      });
    }
    if (isFormElement && ancestorFormPath) {
      errors.push({
        path: `${path}.props.as`,
        code: 'nested-form',
        message: `form at ${path} is nested inside the form at ${ancestorFormPath}; browsers drop the inner form element, so its fields would submit with the outer form`,
        suggestion: 'keep one form wrapper, or move this form outside the outer one',
      });
    }
    // A link card renders an <a> around its children, so an interactive
    // descendant (button, form control, another link surface, a widget
    // with its own buttons) becomes <a><button></a>: invalid HTML where
    // clicking the inner control navigates instead of acting. Plain
    // content (text, a label badge, an href-less breadcrumb) is fine,
    // and a disabled link card drops its href, so it is not a link.
    const isLinkSurface =
      component.id === 'card' && props !== undefined &&
      typeof props.href === 'string' && props.href !== '' && props.disabled !== true;
    if (ancestorLinkPath) {
      const itemsHref = () => {
        if (typeof props?.items !== 'string') return false;
        if (component.id === 'breadcrumb') {
          const parsed = parsePlanOptions(props.items, 'items');
          return parsed.options?.some((o) => o.label !== o.value) ?? false;
        }
        const parsed = parsePlanOptions(props.items, 'items', undefined, { allowHref: true });
        return parsed.options?.some((o) => o.href && !o.disabled) ?? false;
      };
      const interactive =
        INTERACTIVE_COMPONENTS.has(component.id) ||
        ((component.id === 'avatar' || component.id === 'badge' || component.id === 'card') &&
          typeof props?.href === 'string' && props.href !== '' && props.disabled !== true) ||
        (component.id === 'badge' && props?.removable === true) ||
        ((component.id === 'alert' || component.id === 'toast') && props?.showCloseButton === true) ||
        ((component.id === 'breadcrumb' || component.id === 'stepper') && itemsHref());
      if (interactive) {
        errors.push({
          path,
          code: 'nested-interactive',
          message: `${component.id} is interactive but sits inside the link card at ${ancestorLinkPath}; the generated screen nests it in an <a>, so clicking it navigates instead of acting`,
          suggestion: 'move it outside the link card, or drop the card "href" and link only the title',
        });
      }
    }
    if (
      props && typeof props.name === 'string' && props.name &&
      component.id !== 'button' && !props.name.endsWith('[]')
    ) {
      const namePath = `${path}.props.name`;
      // Submission scope: an explicit `form` prop wins, otherwise the
      // enclosing as="form" wrapper; separate forms may reuse a name.
      const formKey = typeof props.form === 'string' ? props.form : ancestorFormPath ?? '';
      const key = `${formKey}\0${props.name}`;
      const firstUse = seenFormNames.get(key);
      if (firstUse) {
        // A checkbox group submits every checked value under one name;
        // anything else sharing the key overwrites/hides a value (two
        // radio groups even merge into one native group).
        const checkboxGroup =
          component.id === 'checkbox' && firstUse.component === 'checkbox';
        if (!checkboxGroup) {
          errors.push({
            path: namePath,
            code: 'duplicate-name',
            message: `duplicate name "${props.name}"; already used at ${firstUse.path} — two controls submitting under one name lose the second value (FormData.get returns the first only)`,
            suggestion: `rename one of them, e.g. "${props.name}-2" (a checkbox group or a "${props.name}[]" array name may share)`,
          });
        }
      } else {
        seenFormNames.set(key, { path: namePath, component: component.id });
      }
    }
    // A required control the user cannot reach or edit (hidden/inert on
    // itself or an ancestor, or readOnly) with an empty initial value
    // blocks submission on a field nobody can fill; a hidden one is not
    // even focusable, so the browser cannot show the validation message.
    // A disabled required control is the mirror failure: it is barred
    // from constraint validation (and a native control's value is not
    // submitted at all), so the form silently submits without the
    // required value. The same holds when every choice is disabled:
    // all options of a select/combobox/radio/toggle-group, or every
    // date in a calendar's min..max range — and when a choice control
    // is given no options at all (codegen emits options={[]}, and a
    // defaultValue naming no option shows blank and submits empty).
    // Token-select is exempt: it is free text with a datalist.
    const blockedBy = props?.hidden === true ? 'hidden'
      : props?.inert === true ? 'inert'
      : ancestorBlockedBy;
    if (props && props.required === true) {
      const satisfied =
        props.defaultChecked === true ||
        (typeof props.defaultValue === 'string' && props.defaultValue !== '') ||
        (typeof props.defaultValue === 'number' && props.defaultValue > 0) ||
        (typeof props.selected === 'string' && props.selected !== '');
      if (props.disabled === true) {
        errors.push({
          path: `${path}.props.required`,
          code: 'unfillable-required',
          message: `required ${component.id} is disabled; disabled controls skip required validation and native values are not submitted, so the form would submit without this required value`,
          suggestion: 'remove "required" or "disabled" (use "readOnly" for a prefilled value the user should not edit)',
        });
      } else if (
        ['select', 'combobox', 'radio', 'toggle-group'].includes(component.id) &&
        props.options === undefined
      ) {
        errors.push({
          path: `${path}.props.required`,
          code: 'unfillable-required',
          message: `required ${component.id} is given no options; the generated control offers nothing to pick, so the user cannot fill it and submission stays blocked`,
          suggestion: 'add "options" (e.g. "10:10시, 11:11시") or remove "required"',
        });
      } else if (!satisfied) {
        let unfillable = blockedBy ?? (props.readOnly === true ? 'readOnly' : null);
        if (!unfillable && typeof props.options === 'string' && component.id !== 'token-select') {
          const parsed = parsePlanOptions(props.options, 'options');
          if (parsed.options && parsed.options.length > 0 && parsed.options.every((o) => o.disabled)) {
            unfillable = 'disabled in every option';
          }
        }
        if (!unfillable && component.id === 'calendar'
          && typeof props.min === 'string' && typeof props.max === 'string'
          && typeof props.disabledDates === 'string') {
          const disabled = new Set(props.disabledDates.split(',').map((d) => d.trim()).filter(Boolean));
          const start = Date.parse(`${props.min}T00:00:00Z`);
          const end = Date.parse(`${props.max}T00:00:00Z`);
          const days = Math.round((end - start) / 86_400_000) + 1;
          if (days > 0 && days <= disabled.size) {
            let allDisabled = true;
            for (let i = 0; i < days; i += 1) {
              const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
              if (!disabled.has(day)) { allDisabled = false; break; }
            }
            if (allDisabled) unfillable = 'disabled on every date in its min/max range';
          }
        }
        if (unfillable) {
          errors.push({
            path: `${path}.props.required`,
            code: 'unfillable-required',
            message: `required ${component.id} is ${unfillable} with no initial value; the user cannot fill it, so submission stays blocked (a hidden field cannot even show the validation message)`,
            suggestion: 'remove "required", drop the hidden/inert/readOnly/disabled state, or give it a satisfying defaultValue/defaultChecked',
          });
        }
      }
    }
    const layout = validateLayout(node.layout, `${path}.layout`);
    if (layout) out.layout = layout;
    if (node.tokenRefs !== undefined) {
      if (!Array.isArray(node.tokenRefs)) {
        errors.push({ path: `${path}.tokenRefs`, code: 'invalid-token-refs', message: 'tokenRefs must be an array of token ids' });
      } else {
        const refs = node.tokenRefs
          .map((ref, i) => resolveToken(ref, `${path}.tokenRefs[${i}]`))
          .filter((ref): ref is string => Boolean(ref));
        if (refs.length > 0) out.tokenRefs = [...new Set(refs)];
      }
    }
    const registeredSlots = component.slots;
    if (
      Array.isArray(node.children) && node.children.length > 0 &&
      registeredSlots !== undefined && !registeredSlots.includes('default')
    ) {
      errors.push({
        path: `${path}.children`,
        code: 'no-default-slot',
        message: `${component.id} has no default slot for child nodes (registered slots: ${registeredSlots.join(', ') || 'none'})`,
        suggestion: 'put text in props.children, or nest inside a container/card/modal',
      });
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children)) {
        errors.push({ path: `${path}.children`, code: 'invalid-children', message: 'children must be an array of nodes' });
      } else {
        const children = node.children
          .map((child, i) => visit(child, `${path}.children[${i}]`, depth + 1, blockedBy, isFormElement ? path : ancestorFormPath, isLinkSurface ? path : ancestorLinkPath))
          .filter((child): child is CompositionNode => Boolean(child));
        if (children.length > 0) out.children = children;
      }
    }
    if (node.slots !== undefined) {
      if (!isRecord(node.slots)) {
        errors.push({ path: `${path}.slots`, code: 'invalid-slots', message: 'slots must map slot names to node arrays' });
      } else {
        const slots: Record<string, CompositionNode[]> = {};
        for (const [slot, slotNodes] of Object.entries(node.slots)) {
          if (registeredSlots !== undefined && !registeredSlots.includes(slot)) {
            errors.push({
              path: `${path}.slots.${slot}`,
              code: 'unknown-slot',
              message: `${component.id} uses unknown slot "${slot}" (registered slots: ${registeredSlots.join(', ') || 'none'})`,
              suggestion: didYouMean(slot, registeredSlots) ?? (registeredSlots.length ? `use slots.${registeredSlots[0]}` : 'use props.children for text'),
            });
            continue;
          }
          if (!Array.isArray(slotNodes)) {
            errors.push({ path: `${path}.slots.${slot}`, code: 'invalid-slots', message: `slot "${slot}" must be an array of nodes` });
            continue;
          }
          const resolved = slotNodes
            .map((child, i) => visit(child, `${path}.slots.${slot}[${i}]`, depth + 1, blockedBy, isFormElement ? path : ancestorFormPath, isLinkSurface ? path : ancestorLinkPath))
            .filter((child): child is CompositionNode => Boolean(child));
          if (resolved.length > 0) slots[slot] = resolved;
        }
        if (Object.keys(slots).length > 0) out.slots = slots;
      }
    }
    return out;
  };

  if (!isRecord(request)) {
    errors.push({ path: 'request', code: 'invalid-request', message: 'design request must be an object' });
  }
  const req = isRecord(request) ? request : {};
  const hasRoot = isRecord(req.root);
  const rootInput = hasRoot ? req.root : req;
  const root = errors.length === 0 ? visit(rootInput, 'root', 0) : null;

  for (const control of formPropControls) {
    if (!formElementIds.has(control.formProp)) {
      errors.push({
        path: `${control.path}.props.form`,
        code: 'unknown-form-owner',
        message: `${control.component} names form "${control.formProp}", but no container/layout with as="form" and that id exists in the plan; an explicit form attribute overrides nesting, so its value would be omitted from submission and required validation would not run`,
        suggestion: 'set its "form" prop to the id of an as="form" container/layout in the plan, or remove it to use the enclosing form',
      });
    }
  }

  for (const button of formActionButtons) {
    // An explicit `form` prop overrides ancestry in the browser, so it
    // must name an as="form" element in this plan; without one, the
    // enclosing form (if any) is the owner.
    const owned = button.formProp
      ? formElementIds.has(button.formProp)
      : Boolean(button.ancestorFormPath);
    if (!owned) {
      errors.push({
        path: button.formProp ? `${button.path}.props.form` : `${button.path}.props.buttonType`,
        code: 'orphan-submit-button',
        message: button.formProp
          ? `${button.buttonType} button names form "${button.formProp}", but no container/layout with as="form" and that id exists in the plan; the button would do nothing when clicked`
          : `${button.buttonType} button is not inside a form; the generated screen renders it outside any <form>, so clicking it does nothing and required validation never runs`,
        suggestion: 'wrap the fields and this button in a container/layout with as="form", or set its "form" prop to that form\'s id',
      });
    }
  }

  const planLayout = hasRoot ? validateLayout(req.layout, 'layout') : undefined;
  let planTokenRefs: string[] | undefined;
  if (hasRoot && req.tokenRefs !== undefined) {
    if (!Array.isArray(req.tokenRefs)) {
      errors.push({ path: 'tokenRefs', code: 'invalid-token-refs', message: 'tokenRefs must be an array of token ids' });
    } else {
      const refs = req.tokenRefs
        .map((ref, i) => resolveToken(ref, `tokenRefs[${i}]`))
        .filter((ref): ref is string => Boolean(ref));
      if (refs.length > 0) planTokenRefs = [...new Set(refs)];
    }
  }

  if (hasRoot) {
    for (const key of Object.keys(req)) {
      if (!REQUEST_KEYS.includes(key)) {
        errors.push({
          path: key,
          code: 'unknown-request-key',
          message: `unknown request key "${key}"; a plan request is ${REQUEST_KEYS.join('/')} only`,
          suggestion: didYouMean(key, REQUEST_KEYS) ?? 'remove it, or move node data under "root"',
        });
      }
    }
    for (const key of REQUEST_STRING_KEYS) {
      const value = req[key];
      if (value !== undefined && (typeof value !== 'string' || !value.trim())) {
        errors.push({
          path: key,
          code: `invalid-${key}`,
          message: `"${key}" must be a non-empty string`,
          suggestion: `"${key}": "..."`,
        });
      }
    }
    // "title" is the informal alias authors write for the plan name; it
    // used to be dropped silently, so map it (reported) instead.
    if (typeof req.title === 'string' && req.title.trim()) {
      if (req.name !== undefined) {
        errors.push({
          path: 'title',
          code: 'invalid-title',
          message: '"title" and "name" both set the plan name; keep only "name"',
          suggestion: 'remove "title"',
        });
      } else {
        mappings.push({ path: 'title', code: 'title-mapped', message: 'request "title" mapped to plan name' });
      }
    }
  }

  const report: CompositionReport = {
    ok: errors.length === 0 && Boolean(root),
    errors,
    mappings,
    usedComponents: [...usedComponentCounts.entries()]
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => (a.id < b.id ? -1 : 1)),
    usedTokens: [...usedTokens].sort(),
    nodeCount,
    manifestContentHash: manifest.contentHash,
  };
  if (!report.ok || !root) return { plan: null, report };

  const plan: CompositionPlan = {
    id: typeof req.id === 'string' && req.id ? req.id : 'composition',
    name: typeof req.name === 'string' && req.name ? req.name
      : typeof req.title === 'string' && req.title.trim() ? req.title : 'Composition',
    root,
  };
  if (typeof req.description === 'string' && req.description) plan.description = req.description;
  if (planLayout) plan.layout = planLayout;
  if (planTokenRefs) plan.tokenRefs = planTokenRefs;
  return { plan, report };
}

/** A validated plan is already template-shaped; saving it needs no rewrite. */
export function compositionPlanToTemplate(plan: CompositionPlan): CompositionPlan {
  return plan;
}

/**
 * Parses plan JSON pasted into the plugin UI. Syntax/emptiness problems
 * become a structured issue in the same shape as validation errors, so the
 * UI renders one report format for every failure mode.
 */
export function parseCompositionPlanJson(rawText: unknown): {
  request: unknown;
  error: CompositionIssue | null;
} {
  const text = rawText instanceof Uint8Array ? decodeAuthoredText(rawText) : rawText;
  if (typeof text !== 'string' || !text.trim()) {
    return {
      request: null,
      error: {
        path: 'request',
        code: 'empty-plan',
        message: 'composition plan JSON이 비어 있습니다',
        suggestion: '예시 불러오기를 눌러 형식을 확인하세요',
      },
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripUtf8Bom(text));
  } catch (e) {
    return {
      request: null,
      error: {
        path: 'request',
        code: 'invalid-json',
        message: `JSON 파싱 실패: ${e instanceof Error ? e.message : String(e)}`,
        suggestion: '쉼표와 따옴표, 중괄호 짝을 확인하세요',
      },
    };
  }
  const duplicateKeys = findDuplicateJsonKeys(text);
  if (duplicateKeys.length > 0) {
    const first = duplicateKeys[0];
    return {
      request: null,
      error: {
        path: first.path,
        code: 'duplicate-json-key',
        message: `중복된 JSON 키 "${first.key}" (${first.path}) — 뒤 값이 앞 값을 조용히 덮어씁니다`,
        suggestion: '같은 키를 하나로 합친 뒤 다시 검증하세요',
      },
    };
  }
  if (!isRecord(parsed)) {
    return {
      request: null,
      error: {
        path: 'request',
        code: 'invalid-request',
        message: 'composition plan은 객체(JSON object)여야 합니다',
        suggestion: '{ "id": "...", "name": "...", "root": { "component": "container", ... } } 형태를 사용하세요',
      },
    };
  }
  return { request: parsed, error: null };
}

/** Built-in example for the plugin UI; registered components/tokens only. */
export const EXAMPLE_COMPOSITION_PLAN: CompositionPlan = {
  id: 'dashboard-example',
  name: 'Dashboard 예시',
  layout: { backgroundToken: '--atom-color-primary-subtle', gapToken: '--atom-space-4' },
  root: {
    component: 'container',
    props: { componentType: 'boxed', variant: 'standard' },
    layout: { direction: 'vertical', gapToken: '--atom-space-4' },
    children: [
      {
        component: 'card',
        props: { componentType: 'outlined', variant: 'elevated' },
        layout: { gapToken: '--atom-space-3', paddingToken: '--atom-space-4' },
        children: [
          { component: 'badge', props: { children: 'Active', variant: 'success' } },
          { component: 'input', props: { componentType: 'outlined', variant: 'standard' } },
          {
            component: 'button',
            props: { children: '저장하기', componentType: 'solid', size: 'md', variant: 'primary' },
            tokenRefs: ['--atom-color-primary', '--atom-radius-md'],
          },
          {
            component: 'button',
            props: { children: '취소', componentType: 'outline', size: 'md', variant: 'secondary' },
          },
        ],
      },
    ],
  },
};

/**
 * Whether the UI may enable assembly: validation passed AND every used
 * component is already synced into the file. Anything else stays atomic —
 * the adapter re-validates on assemble regardless of this gate.
 */
export function compositionCanAssemble(
  report: CompositionReport,
  assembly: AssemblyPlan | null
): { canAssemble: boolean; reason: string } {
  if (!report.ok) {
    return { canAssemble: false, reason: `검증 오류 ${report.errors.length}건을 먼저 고쳐주세요` };
  }
  if (!assembly) {
    return { canAssemble: false, reason: '먼저 검증하기를 실행해주세요' };
  }
  if (!assembly.ready) {
    return {
      canAssemble: false,
      reason: `먼저 동기화해야 할 컴포넌트: ${assembly.missingComponentIds.join(', ')}`,
    };
  }
  return { canAssemble: true, reason: '조립할 수 있어요' };
}

/** Plain-text report lines for the plugin UI (rendered as text, never HTML). */
export function formatCompositionReportLines(
  report: CompositionReport,
  assembly?: AssemblyPlan | null,
  warnings?: string[]
): string[] {
  const lines: string[] = [];
  lines.push(
    report.ok
      ? `✅ 검증 통과 · 노드 ${report.nodeCount}개`
      : `❌ 검증 실패 · 오류 ${report.errors.length}건 (아무것도 만들지 않았어요)`
  );
  for (const error of report.errors) {
    lines.push(`- [${error.code}] ${error.path}: ${error.message}`);
    if (error.suggestion) lines.push(`  ↳ 제안: ${error.suggestion}`);
  }
  if (report.mappings.length > 0) {
    lines.push(`🔁 자동 매핑 ${report.mappings.length}건:`);
    for (const mapping of report.mappings) {
      lines.push(`- [${mapping.code}] ${mapping.path}: ${mapping.message}`);
    }
  }
  if (report.usedComponents.length > 0) {
    lines.push(
      `🧩 사용 컴포넌트: ${report.usedComponents.map((c) => `${c.id}×${c.count}`).join(', ')}`
    );
  }
  if (report.usedTokens.length > 0) {
    lines.push(`🎨 사용 토큰: ${report.usedTokens.join(', ')}`);
  }
  if (assembly && assembly.missingComponentIds.length > 0) {
    lines.push(
      `⚠️ 아직 동기화되지 않은 컴포넌트: ${assembly.missingComponentIds.join(', ')} — Components/Sync 탭에서 먼저 생성·동기화하세요`
    );
  }
  if (assembly && assembly.unappliedContentProps.length > 0) {
    lines.push(
      `⚠️ Figma 인스턴스에 자동 적용되지 않아 수동 입력이 필요한 내용 ${assembly.unappliedContentProps.length}건: ` +
        assembly.unappliedContentProps
          .map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`)
          .join(', ')
    );
  }
  if (assembly && assembly.attemptedContentProps.length > 0) {
    lines.push(
      `ℹ️ 라벨 레이어·상태 variant가 일치하면 자동 적용을 시도하는 내용 ${assembly.attemptedContentProps.length}건(불일치 시 수동 입력): ` +
        assembly.attemptedContentProps
          .map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`)
          .join(', ')
    );
  }
  if (assembly && assembly.unappliedDesignProps.length > 0) {
    lines.push(
      `⚠️ 동기화된 variant 세트에 없어 다른 variant로 조립되는 디자인 축 ${assembly.unappliedDesignProps.length}건: ` +
        assembly.unappliedDesignProps
          .map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`)
          .join(', ')
    );
  }
  if (assembly && assembly.unappliedLayoutProps.length > 0) {
    lines.push(
      `⚠️ Figma 인스턴스에 자동 적용되지 않아 수동 조정이 필요한 레이아웃 ${assembly.unappliedLayoutProps.length}건: ` +
        assembly.unappliedLayoutProps
          .map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`)
          .join(', ')
    );
  }
  for (const warning of warnings ?? []) {
    lines.push(`⚠️ ${warning}`);
  }
  return lines;
}

export interface AssemblyStep {
  path: string;
  componentId: string;
  figmaName: string;
  /** Existing set/component to instantiate; null when not synced yet. */
  existingNodeId: string | null;
  action: 'instantiate' | 'missing-report';
  variant: string | null;
  type: string | null;
  status: string | null;
  size: string | null;
  text: string | null;
  /**
   * Validated content props (label, items, options, columns/rows, state…)
   * carried into the handoff. Axis props (variant/type/status/size) and
   * children (text) live on their own fields; everything else the plan
   * asked for must appear here so Figma assembly never silently drops the
   * prototype's content and hands the designer empty shells.
   */
  contentProps: Record<string, string | number | boolean>;
  layout: Record<string, string>;
  tokenRefs: string[];
  childPaths: string[];
  /** Children grouped by target slot ('default' for plain children). */
  slotPlacements: { slot: string; childPaths: string[] }[];
}

export interface AssemblyPlan {
  steps: AssemblyStep[];
  missingComponentIds: string[];
  /** True only when every node can be instantiated from a synced set. */
  ready: boolean;
  /**
   * Content props the adapter cannot write into a synced instance
   * (structured data, state, form wiring). `ready` alone must never be
   * read as a finished handoff while this is non-empty — the designer
   * would receive shells and have to retype the prototype's content.
   */
  unappliedContentProps: {
    path: string;
    componentId: string;
    prop: string;
    value: string | number | boolean;
  }[];
  /**
   * Props with no Figma representation at all (form name, buttonType,
   * aria wiring…). They stay in the plan/generated code; telling the
   * designer to type them into an instance is wrong guidance, so they
   * are reported separately and never count as manual Figma input.
   */
  codeOnlyContentProps: {
    path: string;
    componentId: string;
    prop: string;
    value: string | number | boolean;
  }[];
  /**
   * Structured label props (stepper/table/nav items…) the adapter writes
   * into the instance's label layers when they line up exactly. Not
   * manual input — telling the designer to retype them contradicts the
   * adapter — but not guaranteed either, so they still block
   * `contentComplete` until assembly actually writes them.
   */
  attemptedContentProps: {
    path: string;
    componentId: string;
    prop: string;
    value: string | number | boolean;
  }[];
  /**
   * Layout fields on leaf nodes (no children): there is no slot host or
   * wrapper frame to write gap/padding/background onto, so the adapter
   * cannot apply them inside a synced instance. Layout on a node with
   * children is applied to its slot host frame (or wrapper fallback).
   */
  unappliedLayoutProps: {
    path: string;
    componentId: string;
    prop: string;
    value: string;
  }[];
  /**
   * Design axes (variant/type/status/size) the synced set cannot
   * instantiate as requested. The studio matrix capture syncs only
   * Type x Variable x Status(default/hover/disabled) at the default
   * size, so status=loading or size=lg lands as a different variant;
   * reporting contentComplete anyway told the designer the handoff
   * was finished. When the adapter supplies real variant names every
   * axis is checked against them instead.
   */
  unappliedDesignProps: {
    path: string;
    componentId: string;
    prop: string;
    value: string;
  }[];
  /** True only when every content prop and layout field is applied. */
  contentComplete: boolean;
}

/**
 * Dry-run assembly planning: matches every plan node to an already-synced
 * Figma component set/component (pluginData manifest id first, then the
 * explicit legacy name mapping). Missing components are reported, never
 * invented as freeform layers, so the adapter can refuse atomically.
 */
export function planCompositionAssembly(
  plan: CompositionPlan,
  manifest: AtomManifestLike,
  existing: ExistingFigmaComponent[]
): AssemblyPlan {
  const byId = new Map(manifest.components.map((c) => [c.id, c]));
  const steps: AssemblyStep[] = [];
  const missing = new Set<string>();
  const variantNamesByPath = new Map<string, string[] | undefined>();

  const matchNode = (component: ManifestComponentLike): ExistingFigmaComponent | null => {
    const byManifestId = existing.find((node) => node.manifestId === component.id);
    if (byManifestId) return byManifestId;
    const names = legacyFigmaNames(component);
    return (
      existing.find(
        (node) =>
          !node.manifestId &&
          (names.includes(node.name) || isLegacySingleComponentName(component, node.name))
      ) ?? null
    );
  };

  const walk = (node: CompositionNode, path: string) => {
    const component = byId.get(node.component);
    const match = component ? matchNode(component) : null;
    if (!match) missing.add(node.component);
    variantNamesByPath.set(path, match?.variantNames);
    const childPaths: string[] = [];
    const slotPlacements: { slot: string; childPaths: string[] }[] = [];
    const step: AssemblyStep = {
      path,
      componentId: node.component,
      figmaName: component ? figmaComponentSetName(component) : node.component,
      existingNodeId: match?.nodeId ?? null,
      action: match ? 'instantiate' : 'missing-report',
      // Components whose real prop is `variable` spell the same design
      // axis that way in a plan; assembly must carry it or the synced
      // set's first variant is instantiated whatever was requested.
      variant:
        typeof node.props?.variant === 'string'
          ? node.props.variant
          : typeof node.props?.variable === 'string'
            ? node.props.variable
            : null,
      type:
        typeof node.props?.componentType === 'string'
          ? node.props.componentType
          : typeof node.props?.type === 'string'
            ? node.props.type
            : null,
      status: typeof node.props?.status === 'string' ? node.props.status : null,
      size: typeof node.props?.size === 'string' ? node.props.size : null,
      text: typeof node.props?.children === 'string' ? node.props.children : null,
      contentProps: Object.fromEntries(
        Object.entries(node.props ?? {}).filter(
          ([key, value]) =>
            !['variant', 'variable', 'componentType', 'type', 'status', 'size', 'children'].includes(key) &&
            (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        )
      ) as Record<string, string | number | boolean>,
      layout: node.layout ?? {},
      tokenRefs: node.tokenRefs ?? [],
      childPaths,
      slotPlacements,
    };
    steps.push(step);
    const defaultPaths: string[] = [];
    (node.children ?? []).forEach((child, i) => {
      const childPath = `${path}.children[${i}]`;
      childPaths.push(childPath);
      defaultPaths.push(childPath);
      walk(child, childPath);
    });
    if (defaultPaths.length > 0) slotPlacements.push({ slot: 'default', childPaths: defaultPaths });
    for (const [slot, slotNodes] of Object.entries(node.slots ?? {})) {
      const paths: string[] = [];
      slotNodes.forEach((child, i) => {
        const childPath = `${path}.slots.${slot}[${i}]`;
        childPaths.push(childPath);
        paths.push(childPath);
        walk(child, childPath);
      });
      if (paths.length > 0) slotPlacements.push({ slot, childPaths: paths });
    }
  };

  walk(plan.root, 'root');
  const collect = (pick: (step: AssemblyStep) => string[]) =>
    steps.flatMap((step) =>
      pick(step).map((prop) => ({
        path: step.path,
        componentId: step.componentId,
        prop,
        value: prop === 'children' ? (step.text ?? '') : step.contentProps[prop],
      }))
    );
  const unappliedContentProps = collect(unappliedFigmaContentProps);
  const attemptedContentProps = collect(attemptedFigmaContentProps);
  const unappliedLayoutProps = steps
    .filter((step) => step.childPaths.length === 0)
    .flatMap((step) =>
      Object.entries(step.layout).map(([prop, value]) => ({
        path: step.path,
        componentId: step.componentId,
        prop,
        value,
      }))
    );
  // Design axes the synced set cannot instantiate as requested (see
  // AssemblyPlan.unappliedDesignProps). Missing components already
  // block `ready`, so only matched steps are judged here.
  const CAPTURED_STATUSES = ['default', 'hover', 'disabled'];
  const unappliedDesignProps = steps
    .filter((step) => step.action === 'instantiate')
    .flatMap((step) => {
      const names = variantNamesByPath.get(step.path);
      const axisApplied = (axis: 'variant' | 'type' | 'status' | 'size', value: string) =>
        names && names.length > 0
          ? pickVariantByAxes(names, { [axis]: value }).matched
          : null;
      const out: { path: string; componentId: string; prop: string; value: string }[] = [];
      const push = (prop: string, value: string) =>
        out.push({ path: step.path, componentId: step.componentId, prop, value });
      if (step.variant && axisApplied('variant', step.variant) === false) {
        push('variant', step.variant);
      }
      if (step.type && axisApplied('type', step.type) === false) {
        push('type', step.type);
      }
      if (
        step.status &&
        !CAPTURED_STATUSES.includes(step.status) &&
        axisApplied('status', step.status) !== true
      ) {
        push('status', step.status);
      }
      if (step.size && step.size !== 'md' && axisApplied('size', step.size) !== true) {
        push('size', step.size);
      }
      return out;
    });
  return {
    steps,
    missingComponentIds: [...missing].sort(),
    ready: missing.size === 0,
    unappliedContentProps,
    attemptedContentProps,
    codeOnlyContentProps: collect(codeOnlyFigmaContentProps),
    unappliedLayoutProps,
    unappliedDesignProps,
    contentComplete:
      unappliedContentProps.length === 0 &&
      attemptedContentProps.length === 0 &&
      unappliedLayoutProps.length === 0 &&
      unappliedDesignProps.length === 0,
  };
}

/**
 * Content props whose string value is human-readable copy the Figma
 * adapter can write into a matching text node inside the instance
 * (matched by node name, e.g. a "label" text layer). Everything else —
 * structured data (items/options/columns/rows/data), state
 * (defaultChecked/current/active/selected…), form wiring (name/form) —
 * cannot be rendered into a synced instance generically, so the adapter
 * reports it as unapplied instead of dropping it silently.
 */
// Visible copy only: aria-only names (badge removeLabel, table
// regionLabel) are code-only below — as text assignments a removable
// badge's removeLabel claimed the instance's sole text layer through
// the single-assignment fallback and overwrote the visible badge copy
// with its screen-reader name, behind a complete report.
const FIGMA_TEXT_CONTENT_PROPS = new Set([
  'label', 'title', 'description', 'placeholder', 'content', 'trigger',
  'caption', 'fallback', 'brand', 'copyright', 'emptyText', 'helperText',
  'error', 'loadingText', 'separator',
]);

/**
 * defaultValue that is literally the text the closed/typed control
 * shows: input/textarea/date-picker display it as-is, and a closed
 * select/combobox/token-select displays the chosen option's label.
 * Writing the placeholder instead (or the raw option id "2") hands the
 * designer a different screen than the prototype, so the resolved
 * display text is a text assignment and the placeholder is suppressed
 * while a value shows. Selection-as-highlight (radio/toggle-group/
 * tabs) has no text form and is attempted through an exact state
 * variant instead (see figmaSelectionStateProps); numeric state
 * (slider/rating/progress) likewise (see figmaNumericStateProps).
 * An option id with no options to
 * resolve against also stays
 * manual rather than leaking the id into the instance as copy.
 */
const FIGMA_RAW_VALUE_COMPONENTS = new Set(['input', 'textarea', 'date-picker']);
const FIGMA_OPTION_VALUE_COMPONENTS = new Set(['select', 'combobox', 'token-select']);

export function figmaVisibleDefaultValue(step: AssemblyStep): string | null {
  const value = step.contentProps.defaultValue;
  if (typeof value !== 'string' || value === '') return null;
  if (FIGMA_RAW_VALUE_COMPONENTS.has(step.componentId)) {
    // A password field displays one bullet per character, never the
    // preset value; writing it verbatim would put the plaintext
    // password into the shared Figma file.
    if (step.componentId === 'input' && step.contentProps.inputType === 'password') {
      return '•'.repeat([...value].length);
    }
    return value;
  }
  if (FIGMA_OPTION_VALUE_COMPONENTS.has(step.componentId)) {
    const options = step.contentProps.options;
    if (typeof options !== 'string') return null;
    const match = parsePlanOptions(options, 'options').options?.find((o) => o.value === value);
    return match ? match.label : null;
  }
  return null;
}

/**
 * Copy that only shows in a state the plan is not in: loadingText
 * without loading (accordion/dropdown/tree/token-select also need an empty
 * collection), emptyText while loading or while items/options/rows
 * exist, helperText under an error (every field renders
 * error ?? helperText), avatar fallback initials while src shows
 * the image, and a breadcrumb separator with fewer than two items
 * (it renders only between items). Assigning it anyway claimed text layers for
 * copy the prototype never displays — a chart's loadingText alone
 * overwrote the instance's sole layer behind a complete report, and
 * an accordion with items reported both strings unwritten. Hidden
 * conditional copy is code-only, like a placeholder under a value.
 */
const FIGMA_EMPTY_COLLECTION_PROP: Record<string, string> = {
  accordion: 'items',
  'dropdown-menu': 'items',
  'command-palette': 'items',
  select: 'options',
  combobox: 'options',
  'token-select': 'options',
  tree: 'data',
  chart: 'data',
  table: 'rows',
};
// TokenSelect renders its loading copy only inside the empty-filtered
// block, unlike select/combobox/command-palette whose loading row sits
// alongside the options and chart/table which replace/add it outright.
const FIGMA_LOADING_NEEDS_EMPTY = new Set([
  'accordion', 'dropdown-menu', 'tree', 'token-select',
]);

function figmaCollectionIsEmpty(step: AssemblyStep): boolean {
  const prop = FIGMA_EMPTY_COLLECTION_PROP[step.componentId];
  if (!prop) return false;
  const value = step.contentProps[prop];
  return value === undefined || (typeof value === 'string' && value.trim() === '');
}

export function isFigmaHiddenConditionalCopyProp(step: AssemblyStep, prop: string): boolean {
  if (prop === 'separator' && step.componentId === 'breadcrumb') {
    const items = step.contentProps.items;
    const count =
      typeof items === 'string' && items.trim() !== ''
        ? (parsePlanOptions(items, 'items', undefined, { allowHref: true }).options?.length ?? 0)
        : step.text
          ? step.text.split('/').filter((part) => part.trim() !== '').length
          : 0;
    return count < 2;
  }
  if (prop === 'fallback' && step.componentId === 'avatar') {
    // Avatar shows the image while src is set; the fallback initials
    // render only when src is missing or fails to load.
    const src = step.contentProps.src;
    return typeof src === 'string' && src !== '';
  }
  if (prop === 'helperText') {
    const error = step.contentProps.error;
    return typeof error === 'string' && error !== '';
  }
  if (prop === 'loadingText') {
    if (step.contentProps.loading !== true) return true;
    return FIGMA_LOADING_NEEDS_EMPTY.has(step.componentId) && !figmaCollectionIsEmpty(step);
  }
  if (prop === 'emptyText') {
    if (!(step.componentId in FIGMA_EMPTY_COLLECTION_PROP)) return false;
    return step.contentProps.loading === true || !figmaCollectionIsEmpty(step);
  }
  return false;
}

export function figmaContentTextAssignments(
  step: AssemblyStep
): { prop: string; value: string; layerNames?: string[] }[] {
  const visibleDefault = figmaVisibleDefaultValue(step);
  const assignments: { prop: string; value: string; layerNames?: string[] }[] =
    Object.entries(step.contentProps)
      .filter(
        ([prop, value]) =>
          FIGMA_TEXT_CONTENT_PROPS.has(prop) &&
          typeof value === 'string' &&
          value !== '' &&
          // A shown value replaces the placeholder on screen; writing
          // both would put copy the prototype never displays into Figma.
          !(prop === 'placeholder' && visibleDefault !== null) &&
          !isFigmaHiddenConditionalCopyProp(step, prop)
      )
      .map(([prop, value]) => ({
        prop,
        // required renders as "label *" in every labelled component, so
        // the marker rides along with the label text into Figma instead
        // of leaving required as an impossible manual-input instruction.
        value:
          prop === 'label' && step.contentProps.required === true && !(value as string).trimEnd().endsWith('*')
            ? `${value} *`
            : (value as string),
      }));
  if (visibleDefault !== null) {
    assignments.push({
      prop: 'defaultValue',
      value: visibleDefault,
      // Synced scenes name the shown-value layer after the value or the
      // placeholder it replaces, rarely after the prop itself.
      layerNames: ['defaultValue', 'value', 'selected', 'placeholder'],
    });
  }
  return assignments;
}

/**
 * Which text layer each copy prop (and the children text) writes into.
 * Named assignments claim their layer first: children text used to go
 * into the instance's first text layer unconditionally, so an Alert
 * with title + children body lost the body when the title assignment
 * overwrote that same layer — silently, behind a complete report.
 * Children take the first layer no named assignment claimed, and copy
 * with no layer left is reported unwritten instead of overwriting.
 */
export function planFigmaTextWrites(
  step: AssemblyStep,
  textNodes: { id: string; name: string }[]
): {
  writes: { prop: string; value: string; nodeId: string }[];
  unwritten: { prop: string; value: string }[];
} {
  const assignments = figmaContentTextAssignments(step);
  const used = new Set<string>();
  const writes: { prop: string; value: string; nodeId: string }[] = [];
  const unwritten: { prop: string; value: string }[] = [];
  for (const { prop, value, layerNames } of assignments) {
    // A breadcrumb separator repeats between every pair of items, so
    // every separator layer takes the glyph; writing only the first
    // left the rest stale. It also never takes the sole-layer fallback
    // below — that layer is an item label the structured sequence
    // still needs.
    if (prop === 'separator' && step.componentId === 'breadcrumb') {
      const targets = textNodes.filter(
        (n) => !used.has(n.id) && n.name.toLowerCase().includes('separator')
      );
      if (targets.length === 0) {
        unwritten.push({ prop, value });
      } else {
        for (const target of targets) {
          used.add(target.id);
          writes.push({ prop, value, nodeId: target.id });
        }
      }
      continue;
    }
    let named: { id: string; name: string } | undefined;
    for (const layerName of layerNames ?? [prop]) {
      named = textNodes.find(
        (n) => !used.has(n.id) && n.name.toLowerCase().includes(layerName.toLowerCase())
      );
      if (named) break;
    }
    // A single assignment with no children text may use the instance's
    // only text node even when its layer name does not match.
    const target =
      named ??
      (assignments.length === 1 &&
        (!step.text || isFigmaNonVisibleChildrenText(step)) &&
        textNodes.length === 1
        ? textNodes[0]
        : undefined);
    if (target) {
      used.add(target.id);
      writes.push({ prop, value, nodeId: target.id });
    } else {
      unwritten.push({ prop, value });
    }
  }
  // Slash-label children (tabs/breadcrumb/stepper/bottom-nav) are a
  // label sequence, not one string: writing the whole "전체 / 진행 중 /
  // 완료" into the first layer left the other layers stale behind a
  // complete report. figmaStructuredTextSequences places each label;
  // a layer-count mismatch stays a manual warning instead.
  if (step.text && !figmaChildrenLabelSequence(step) && !isFigmaNonVisibleChildrenText(step)) {
    const target = textNodes.find((n) => !used.has(n.id));
    if (target) {
      used.add(target.id);
      writes.push({ prop: 'children', value: step.text, nodeId: target.id });
    } else {
      unwritten.push({ prop: 'children', value: step.text });
    }
  }
  return { writes, unwritten };
}

/**
 * Structured props whose labels are all visible at once in the synced
 * instance (stepper/bottom-nav/breadcrumb/dropdown/command items, radio
 * and toggle-group options, table header + cells), decomposed into the
 * label sequence in document order. A closed select/combobox shows only
 * the chosen value, and accordion items interleave title/content, so
 * those stay manual. Badge counts are extra text layers the sequence
 * cannot place, so badged items stay manual too.
 */
const FIGMA_ITEMS_TEXT_COMPONENTS = new Set([
  'stepper', 'bottom-nav', 'breadcrumb', 'dropdown-menu', 'command-palette',
]);
const FIGMA_OPTIONS_TEXT_COMPONENTS = new Set(['radio', 'toggle-group']);

/**
 * Slash-label children spelling: tabs children is always the tab label
 * list, and breadcrumb/stepper/bottom-nav fall back to it when no
 * structured items prop carries the labels (both codegens split it
 * the same way). Returns the visible labels, or null when the
 * children text is ordinary copy.
 */
export function figmaChildrenLabelSequence(step: AssemblyStep): string[] | null {
  if (!step.text) return null;
  if (step.componentId === 'tabs') {
    const tabs = parsePlanTabLabels(step.text).tabs;
    return tabs && tabs.length > 0 ? tabs.map((t) => t.label) : null;
  }
  if (['breadcrumb', 'stepper', 'bottom-nav'].includes(step.componentId)) {
    const items = step.contentProps.items;
    if (typeof items === 'string' && items.trim() !== '') return null;
    const labels = splitPlanSlashLabels(step.text);
    return labels.length > 0 ? labels : null;
  }
  return null;
}

/**
 * Children text that is not visible copy in the generated prototype:
 * codegen maps it to an aria-only name (progress, table), drops it
 * because a structured/label prop already carries the copy
 * (pagination "1 2 3" in the shipped list-detail template, avatar
 * fallback + children in ai-chat, items + slash children), or the
 * component renders no text children at all (calendar, chart, tree…).
 * Writing it into the instance's first text layer overwrote a page
 * number / duplicated the fallback initials behind a complete report,
 * so it is code-only, like an aria-only name prop. Children codegen
 * maps to the visible label/fallback/trigger/title (switch, avatar
 * without fallback, dropdown without trigger…) stay writable.
 */
const FIGMA_CHILDREN_NEVER_VISIBLE = new Set([
  'progress', 'table', 'pagination', 'calendar', 'chart',
  'command-palette', 'separator', 'skeleton', 'theme-switcher',
  'tree', 'media', 'footer',
]);
const FIGMA_CHILDREN_LABEL_COMPONENTS = new Set([
  'input', 'textarea', 'select', 'combobox', 'date-picker',
  'token-select', 'rating', 'checkbox', 'switch', 'slider',
  'radio', 'toggle-group',
]);

export function isFigmaNonVisibleChildrenText(step: AssemblyStep): boolean {
  if (!step.text) return false;
  if (FIGMA_CHILDREN_NEVER_VISIBLE.has(step.componentId)) return true;
  const props = step.contentProps;
  const has = (prop: string) =>
    typeof props[prop] === 'string' && (props[prop] as string).trim() !== '';
  if (FIGMA_CHILDREN_LABEL_COMPONENTS.has(step.componentId)) return has('label');
  if (step.componentId === 'avatar') return has('fallback') || has('src');
  if (step.componentId === 'accordion') return has('items');
  if (step.componentId === 'dropdown-menu') return has('trigger');
  if (['breadcrumb', 'stepper', 'bottom-nav'].includes(step.componentId)) {
    return has('items');
  }
  return false;
}

export function figmaStructuredTextSequences(
  step: AssemblyStep
): { props: string[]; labels: string[] }[] {
  const sequences: { props: string[]; labels: string[] }[] = [];
  const childrenLabels = figmaChildrenLabelSequence(step);
  if (childrenLabels) sequences.push({ props: ['children'], labels: childrenLabels });
  if (step.componentId === 'table') {
    const parsed = parsePlanTable(step.contentProps.columns, step.contentProps.rows);
    if (parsed.table) {
      const labels = [
        ...(parsed.table.columns ?? []).map((c) => c.label),
        ...(parsed.table.rows ?? []).flat(),
      ];
      if (labels.length > 0) {
        sequences.push({
          props: ['columns', 'rows'].filter((p) => p in step.contentProps),
          labels,
        });
      }
    }
    return sequences;
  }
  const prop = FIGMA_ITEMS_TEXT_COMPONENTS.has(step.componentId)
    ? 'items'
    : FIGMA_OPTIONS_TEXT_COMPONENTS.has(step.componentId)
      ? 'options'
      : null;
  if (prop && typeof step.contentProps[prop] === 'string') {
    const parsed = parsePlanOptions(step.contentProps[prop], prop, undefined, {
      allowHref: true,
      allowBadge: true,
    });
    if (parsed.options && !parsed.options.some((o) => o.badge)) {
      sequences.push({ props: [prop], labels: parsed.options.map((o) => o.label) });
    }
  }
  return sequences;
}

/**
 * Which existing text layers a label sequence may overwrite, by index
 * into the instance's text layers in document order. Step numbers,
 * check marks, separators, and badge counts are marker layers, not
 * label slots. The sequence applies only when the remaining layers
 * line up exactly — a synced table with a different row count must
 * stay manual rather than half-apply and shift every later cell.
 */
export function matchFigmaTextSequence(
  labels: string[],
  existingTexts: string[]
): number[] | null {
  if (labels.length === 0) return null;
  const slots = existingTexts
    .map((text, index) => ({ text: text.trim(), index }))
    .filter(({ text }) => text !== '' && !/^\d+$/.test(text) && !/^[✓✔›»>→/·•|—–-]+$/.test(text))
    .map(({ index }) => index);
  return slots.length === labels.length ? slots : null;
}

/**
 * Props that exist only in generated code; Figma has nowhere to put them.
 * Form wiring, link behavior, keyboard/validation hints, dialog dismissal
 * behavior, and locale (the copy itself already carries the language)
 * must not be reported as manual Figma input. Visual state (disabled,
 * loading, defaultChecked, current…) stays manual — a designer can and
 * should set that on the instance. `required` is handled separately: it
 * is applied as the label's " *" marker when a label exists.
 */
const FIGMA_CODE_ONLY_PROPS = new Set([
  'name', 'form', 'buttonType', 'id', 'className', 'href', 'autoFocus', 'as',
  'tabIndex', 'lang', 'dir', 'inert', 'locale', 'target', 'rel', 'download',
  'inputType', 'autoComplete', 'minLength', 'maxLength', 'pattern',
  'inputMode', 'enterKeyHint', 'spellCheck', 'autoCapitalize', 'autoCorrect',
  'accept', 'multiple', 'autoResize', 'closeOnBackdrop', 'closeOnEscape',
  'live', 'duration', 'pageHrefTemplate', 'persistKey',
  // Aria-only names: they label a control/region for assistive tech and
  // have no visible text layer in Figma (like aria-* above).
  'removeLabel', 'regionLabel',
]);

export function isFigmaCodeOnlyProp(prop: string): boolean {
  return FIGMA_CODE_ONLY_PROPS.has(prop) || prop.startsWith('aria-');
}

/**
 * Visual state props a synced component set can carry as a variant axis
 * (state=disabled, checked=true, plain "Loading" scene names…). True
 * state is attempted by picking that variant during assembly; when the
 * set has no such variant the adapter warns it stays manual. False
 * state is already the synced default (enabled, unchecked, not
 * loading), so it needs no Figma input and is reported code-only —
 * telling the designer to hand-set disabled:false is wrong guidance.
 * Index/id state (stepper current, bottom-nav active, calendar
 * selected) is attempted through an exact axis variant the designer
 * may have synced (current=1, active=booking); without one the
 * adapter warns it stays manual. Default index/id state (page 1,
 * first enabled nav item) is already the synced default.
 */
const FIGMA_STATE_VARIANT_SYNONYMS: Record<string, string[]> = {
  disabled: ['disabled'],
  loading: ['loading'],
  defaultChecked: ['checked', 'on', 'true'],
  indeterminate: ['indeterminate'],
};
const FIGMA_FALSE_DEFAULT_PROPS = new Set([
  ...Object.keys(FIGMA_STATE_VARIANT_SYNONYMS),
  'readOnly',
  'required',
  // hidden=false is how a synced instance already shows.
  'hidden',
]);

/**
 * hidden=true is applied directly by the assembly adapter
 * (node.visible = false on the instance or its wrapper frame), so it
 * is neither manual input nor a conditional variant attempt.
 */
function isFigmaAppliedVisibilityProp(step: AssemblyStep, prop: string): boolean {
  return prop === 'hidden' && step.contentProps[prop] === true;
}

const FIGMA_INDEX_STATE_PROPS: Record<string, string> = {
  stepper: 'current',
  pagination: 'currentPage',
  'bottom-nav': 'active',
  calendar: 'selected',
  tree: 'selectedId',
  accordion: 'openIds',
};

/** Index/id state already showing in the synced default instance. */
function isFigmaDefaultIndexProp(step: AssemblyStep, prop: string): boolean {
  if (step.componentId === 'pagination' && prop === 'currentPage') {
    return step.contentProps[prop] === 1;
  }
  if (step.componentId === 'bottom-nav' && prop === 'active') {
    const items = step.contentProps.items;
    if (typeof items !== 'string') return false;
    const parsed = parsePlanOptions(items, 'items', undefined, {
      allowHref: true,
      allowBadge: true,
    });
    const firstEnabled = parsed.options?.find((o) => !o.disabled);
    return firstEnabled !== undefined && step.contentProps[prop] === firstEnabled.value;
  }
  return false;
}

export function figmaIndexStateProps(step: AssemblyStep): string[] {
  const prop = FIGMA_INDEX_STATE_PROPS[step.componentId];
  if (!prop || !(prop in step.contentProps)) return [];
  if (isFigmaDefaultIndexProp(step, prop)) return [];
  return [prop];
}

/**
 * Selection-as-highlight defaultValue (tabs/toggle-group/radio) has no
 * text form, but a synced set can carry it as an exact axis variant
 * (selected=yearly, value=express, active=<tab label>). Attempt that
 * variant instead of always reporting manual input; without a matching
 * variant the adapter warns it stays manual. Tabs opening on the first
 * enabled tab is already the synced default.
 */
const FIGMA_SELECTION_COMPONENTS = new Set(['tabs', 'toggle-group', 'radio']);

function isFigmaDefaultSelectionProp(step: AssemblyStep, prop: string): boolean {
  if (prop !== 'defaultValue' || step.componentId !== 'tabs') return false;
  if (typeof step.text !== 'string') return false;
  const parsed = parsePlanTabLabels(step.text);
  const firstEnabled = parsed.tabs?.find((t) => !t.disabled);
  return firstEnabled !== undefined && step.contentProps[prop] === firstEnabled.label;
}

export function figmaSelectionStateProps(step: AssemblyStep): string[] {
  if (!FIGMA_SELECTION_COMPONENTS.has(step.componentId)) return [];
  const value = step.contentProps.defaultValue;
  if (typeof value !== 'string' || value === '') return [];
  if (isFigmaDefaultSelectionProp(step, 'defaultValue')) return [];
  return ['defaultValue'];
}

/**
 * Numeric state (slider/rating defaultValue, progress value) has no
 * text form, but a synced set can carry it as an exact axis variant
 * (value=60, defaultvalue=4). Attempt that variant instead of always
 * reporting manual input; without a matching variant the adapter
 * warns it stays manual. A value already showing in the synced
 * default — slider at (or clamped to) its min, unrated, empty
 * progress — needs no Figma input.
 */
const FIGMA_NUMERIC_STATE_PROPS: Record<string, string> = {
  slider: 'defaultValue',
  rating: 'defaultValue',
  progress: 'value',
};

function isFigmaDefaultNumericProp(step: AssemblyStep, prop: string): boolean {
  if (FIGMA_NUMERIC_STATE_PROPS[step.componentId] !== prop) return false;
  const value = step.contentProps[prop];
  if (typeof value !== 'number') return false;
  if (step.componentId === 'slider') {
    const min = step.contentProps.min;
    return value <= (typeof min === 'number' && Number.isFinite(min) ? min : 0);
  }
  return value <= 0;
}

export function figmaNumericStateProps(step: AssemblyStep): string[] {
  const prop = FIGMA_NUMERIC_STATE_PROPS[step.componentId];
  if (!prop) return [];
  const value = step.contentProps[prop];
  if (typeof value !== 'number' || !Number.isFinite(value)) return [];
  if (isFigmaDefaultNumericProp(step, prop)) return [];
  return [prop];
}

/**
 * Numeric config that changes what the designer sees: a slider's range
 * moves the thumb, a rating's max is the star count, a progress max
 * rescales the fill, and showValue adds visible value text. Non-default
 * values are attempted through exact axis variants (max=10,
 * showvalue=true); defaults already showing in the synced instance
 * need no input. Slider step is interaction granularity with no Figma
 * visual, so it is code-only at any value.
 */
const FIGMA_NUMERIC_CONFIG_DEFAULTS: Record<string, Record<string, number | boolean>> = {
  slider: { min: 0, max: 100, showValue: false },
  rating: { max: 5 },
  progress: { max: 100, showValue: false },
};

function isFigmaDefaultNumericConfigProp(step: AssemblyStep, prop: string): boolean {
  const defaults = FIGMA_NUMERIC_CONFIG_DEFAULTS[step.componentId];
  return !!defaults && prop in defaults && step.contentProps[prop] === defaults[prop];
}

function isFigmaCodeOnlyNumericConfigProp(step: AssemblyStep, prop: string): boolean {
  return step.componentId === 'slider' && prop === 'step';
}

/**
 * Date config: a calendar's min/max grey out visible day cells, so
 * non-empty values are attempted through exact axis variants
 * (min=2026-12-20); without a matching variant the adapter warns they
 * stay manual. disabledDates is a comma list, which no Figma axis name
 * can carry, so it stays manual for the designer to grey out. A closed date-picker/input shows only its value, so its
 * min/max/step are validation constraints with nowhere to put them in
 * Figma — code-only, like slider step.
 */
const FIGMA_CALENDAR_DATE_CONFIG_PROPS = ['min', 'max'];

export function figmaDateConfigProps(step: AssemblyStep): string[] {
  if (step.componentId !== 'calendar') return [];
  return FIGMA_CALENDAR_DATE_CONFIG_PROPS.filter((prop) => {
    const value = step.contentProps[prop];
    return typeof value === 'string' && value !== '';
  });
}

function isFigmaCodeOnlyConstraintProp(step: AssemblyStep, prop: string): boolean {
  if (step.componentId === 'date-picker') return prop === 'min' || prop === 'max';
  if (step.componentId === 'input') return prop === 'min' || prop === 'max' || prop === 'step';
  return false;
}

/**
 * Boolean visual config: clear/close buttons, grid/points, striping,
 * collapse and similar chrome toggles. The synced instance already
 * shows the component default, so a default value needs no Figma
 * input; a non-default toggle changes visible chrome and is attempted
 * through an exact axis variant (clearable=true,
 * showclosebutton=false), warning as manual when no variant matches.
 * Defaults mirror the React components (clearable off, close button
 * on, chart grid/points/labels/tooltip on, table hoverable on…).
 */
const FIGMA_BOOLEAN_CONFIG_DEFAULTS: Record<string, Record<string, boolean>> = {
  button: { isIconOnly: false },
  input: { clearable: false, passwordToggle: false },
  textarea: { clearable: false },
  select: { clearable: false },
  combobox: { clearable: false },
  'date-picker': { clearable: false },
  'toggle-group': { clearable: false },
  rating: { clearable: false },
  calendar: { clearable: false },
  'token-select': {
    clearable: false, showColorSwatch: true, showVarId: true, showValueBadge: true,
  },
  modal: { showCloseButton: true },
  sheet: { showCloseButton: true },
  offcanvas: { showCloseButton: true },
  toast: { showCloseButton: true },
  alert: { showCloseButton: false },
  card: { interactive: false },
  container: { gutters: true, center: true },
  nav: { fluid: false },
  navbar: { sticky: false, bordered: true },
  sidebar: { collapsed: false },
  skeleton: { circle: false },
  table: { striped: false, hoverable: true },
  chart: { showGrid: true, showPoints: true, showLabels: true, showTooltip: true },
  'theme-switcher': { showModeBadge: true },
  section: { bordered: false },
  media: { bordered: false },
  stack: { wrap: false },
};

function isFigmaDefaultBooleanConfigProp(step: AssemblyStep, prop: string): boolean {
  const defaults = FIGMA_BOOLEAN_CONFIG_DEFAULTS[step.componentId];
  return !!defaults && prop in defaults && step.contentProps[prop] === defaults[prop];
}

export function figmaBooleanConfigProps(step: AssemblyStep): string[] {
  const defaults = FIGMA_BOOLEAN_CONFIG_DEFAULTS[step.componentId];
  if (!defaults) return [];
  return Object.keys(defaults).filter(
    (prop) =>
      prop in step.contentProps &&
      typeof step.contentProps[prop] === 'boolean' &&
      !isFigmaDefaultBooleanConfigProp(step, prop)
  );
}

export function figmaNumericConfigProps(step: AssemblyStep): string[] {
  const defaults = FIGMA_NUMERIC_CONFIG_DEFAULTS[step.componentId];
  if (!defaults) return [];
  return Object.keys(defaults).filter(
    (prop) => prop in step.contentProps && !isFigmaDefaultNumericConfigProp(step, prop)
  );
}

export function figmaStateVariantProps(step: AssemblyStep): string[] {
  return [
    ...Object.keys(step.contentProps).filter(
      (prop) => prop in FIGMA_STATE_VARIANT_SYNONYMS && step.contentProps[prop] === true
    ),
    ...figmaIndexStateProps(step),
    ...figmaSelectionStateProps(step),
    ...figmaNumericStateProps(step),
    ...figmaNumericConfigProps(step),
    ...figmaDateConfigProps(step),
    ...figmaBooleanConfigProps(step),
  ];
}

export function figmaStateVariantGroups(step: AssemblyStep): string[][] {
  return figmaStateVariantProps(step).map((prop) => {
    if (prop in FIGMA_STATE_VARIANT_SYNONYMS) return FIGMA_STATE_VARIANT_SYNONYMS[prop];
    const value = String(step.contentProps[prop]).toLowerCase();
    // Selection highlight is synced under several axis names; every
    // candidate stays axis-exact so size=yearly cannot masquerade.
    // Numeric state is a value, not a selection, so selected/active
    // axes must not claim it.
    if (prop === 'defaultValue' && figmaNumericStateProps(step).includes(prop)) {
      return [`defaultvalue=${value}`, `value=${value}`];
    }
    if (prop === 'defaultValue') {
      return [`defaultvalue=${value}`, `selected=${value}`, `value=${value}`, `active=${value}`];
    }
    return [`${prop.toLowerCase()}=${value}`];
  });
}

function isFigmaFalseDefaultProp(step: AssemblyStep, prop: string): boolean {
  return FIGMA_FALSE_DEFAULT_PROPS.has(prop) && step.contentProps[prop] === false;
}

/** An empty defaultValue is the synced empty state (placeholder shows). */
function isFigmaEmptyDefaultProp(step: AssemblyStep, prop: string): boolean {
  return prop === 'defaultValue' && step.contentProps[prop] === '';
}

/** Placeholder copy is not displayed while a visible defaultValue shows. */
function isFigmaHiddenPlaceholderProp(step: AssemblyStep, prop: string): boolean {
  return prop === 'placeholder' && figmaVisibleDefaultValue(step) !== null;
}

export function codeOnlyFigmaContentProps(step: AssemblyStep): string[] {
  return [
    ...(isFigmaNonVisibleChildrenText(step) ? ['children'] : []),
    ...Object.keys(step.contentProps).filter(
    (prop) =>
      isFigmaCodeOnlyProp(prop) ||
      isFigmaFalseDefaultProp(step, prop) ||
      isFigmaEmptyDefaultProp(step, prop) ||
      isFigmaHiddenPlaceholderProp(step, prop) ||
      isFigmaHiddenConditionalCopyProp(step, prop) ||
      isFigmaDefaultIndexProp(step, prop) ||
      isFigmaDefaultSelectionProp(step, prop) ||
      isFigmaDefaultNumericProp(step, prop) ||
      isFigmaDefaultNumericConfigProp(step, prop) ||
      isFigmaCodeOnlyNumericConfigProp(step, prop) ||
      isFigmaCodeOnlyConstraintProp(step, prop) ||
      isFigmaDefaultBooleanConfigProp(step, prop)
    ),
  ];
}

/**
 * Props the adapter attempts to apply: structured labels into text
 * layers, and true visual state through the set's state variant.
 */
export function attemptedFigmaContentProps(step: AssemblyStep): string[] {
  return [
    ...figmaStructuredTextSequences(step).flatMap((sequence) => sequence.props),
    ...figmaStateVariantProps(step),
  ];
}

export function unappliedFigmaContentProps(step: AssemblyStep): string[] {
  const applied = new Set(figmaContentTextAssignments(step).map((a) => a.prop));
  // required is applied through the label's " *" marker (see above);
  // without a label nothing carries it, so it stays manual.
  if (applied.has('label') && step.contentProps.required === true) applied.add('required');
  const attempted = new Set(attemptedFigmaContentProps(step));
  return Object.keys(step.contentProps).filter(
    (prop) =>
      !applied.has(prop) &&
      !attempted.has(prop) &&
      !isFigmaCodeOnlyProp(prop) &&
      !isFigmaFalseDefaultProp(step, prop) &&
      !isFigmaEmptyDefaultProp(step, prop) &&
      !isFigmaHiddenPlaceholderProp(step, prop) &&
      !isFigmaHiddenConditionalCopyProp(step, prop) &&
      !isFigmaDefaultIndexProp(step, prop) &&
      !isFigmaDefaultSelectionProp(step, prop) &&
      !isFigmaDefaultNumericProp(step, prop) &&
      !isFigmaDefaultNumericConfigProp(step, prop) &&
      !isFigmaCodeOnlyNumericConfigProp(step, prop) &&
      !isFigmaCodeOnlyConstraintProp(step, prop) &&
      !isFigmaDefaultBooleanConfigProp(step, prop) &&
      !isFigmaAppliedVisibilityProp(step, prop)
  );
}

/**
 * Axis-exact variant selection. Figma variant names are axis assignments
 * ("variant=primary, type=solid") or plain scene names ("Primary").
 * Substring matching false-positives (wanted "primary" matching
 * "variant=primary-hover"), so each wanted axis value must equal a parsed
 * axis value or a whole name segment. Returns the best-scoring index and
 * whether every wanted axis matched.
 */
export function pickVariantByAxes(
  names: string[],
  wanted: {
    variant?: string;
    type?: string;
    status?: string;
    size?: string;
    /** Synonym groups for visual state (disabled, checked/on/true…):
     * a group matches when any synonym equals a parsed axis value
     * (state=disabled, checked=true) or a whole name segment. */
    state?: string[][];
  }
): { index: number; matched: boolean } {
  const { state = [], ...designAxes } = wanted;
  const axes = Object.entries(designAxes).filter(([, v]) => v) as [string, string][];
  if (names.length === 0) return { index: -1, matched: false };
  if (axes.length === 0 && state.length === 0) return { index: 0, matched: true };
  let best = 0;
  let bestScore = -1;
  names.forEach((name, i) => {
    const parsed = new Map<string, string>();
    const segments: string[] = [];
    for (const part of name.split(',')) {
      const eq = part.indexOf('=');
      if (eq > 0) parsed.set(part.slice(0, eq).trim().toLowerCase(), part.slice(eq + 1).trim().toLowerCase());
      else segments.push(part.trim().toLowerCase());
    }
    let score = 0;
    for (const [axis, value] of axes) {
      const v = value.toLowerCase();
      // The studio matrix capture names the design axis `Variable=`
      // (Type/Variable/Status) while plans spell it `variant`; without
      // the alias every synced variant scores the same on that axis
      // and the first one wins whatever the designer requested.
      const axisKeys =
        axis === 'variant' ? ['variant', 'variable'] : [axis.toLowerCase()];
      if (axisKeys.some((key) => parsed.get(key) === v) || segments.includes(v)) score += 1;
    }
    const parsedValues = [...parsed.values()];
    for (const group of state) {
      // "current=1" entries (index/id state) must match that exact
      // axis; a bare value match would let size=1 or current=10
      // masquerade as the wanted step.
      if (group.some((synonym) => {
        const eq = synonym.indexOf('=');
        return eq > 0
          ? parsed.get(synonym.slice(0, eq)) === synonym.slice(eq + 1)
          : parsedValues.includes(synonym) || segments.includes(synonym);
      })) {
        score += 1;
      }
    }
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return { index: best, matched: bestScore === axes.length + state.length };
}

/**
 * Variant pick with design-axis and state matches reported separately.
 * The combined `matched` flag cannot tell "right design, missing state"
 * from "wrong design and missing state", and keying the design warning
 * on it suppressed that warning whenever the state also missed — a
 * wrong variant landed in Figma behind a complete-looking report.
 */
export function pickFigmaVariant(
  names: string[],
  wanted: {
    variant?: string;
    type?: string;
    status?: string;
    size?: string;
    state?: string[][];
  }
): { index: number; designMatched: boolean; stateMatched: boolean } {
  const { state = [], ...design } = wanted;
  const { index } = pickVariantByAxes(names, wanted);
  const picked = index >= 0 ? [names[index]] : [];
  return {
    index,
    designMatched: picked.length > 0 && pickVariantByAxes(picked, design).matched,
    stateMatched:
      state.length === 0 ||
      (picked.length > 0 && pickVariantByAxes(picked, { state }).matched),
  };
}

/**
 * Frame names inside a synced component that mark a slot host. Assembly
 * places child nodes into a descendant frame named `slot:<name>` (or
 * `slot/default` style) when the component provides one; otherwise it
 * falls back to the wrapper frame and warns.
 */
export function figmaSlotFrameNames(slot: string): string[] {
  return [`slot:${slot}`, `slot/${slot}`, `AtomSlot / ${slot}`];
}

/** Templates embedded in the manifest, as starting composition plans. */
export function templatePlansFromManifest(manifest: unknown): CompositionPlan[] {
  if (!isRecord(manifest) || !Array.isArray(manifest.templates)) return [];
  const plans: CompositionPlan[] = [];
  for (const entry of manifest.templates) {
    if (!isRecord(entry) || !isRecord(entry.plan) || !isRecord(entry.plan.root)) continue;
    const plan = entry.plan as unknown as CompositionPlan;
    plans.push(JSON.parse(JSON.stringify(plan)) as CompositionPlan);
  }
  return plans;
}

export function templatePlanFromManifest(manifest: unknown, id: string): CompositionPlan | null {
  return templatePlansFromManifest(manifest).find((p) => p.id === id) ?? null;
}

/** Slot-aware example: children addressed to named slots explicitly. */
export const SLOT_EXAMPLE_COMPOSITION_PLAN: CompositionPlan = {
  id: 'slot-example',
  name: 'Slot 예시',
  layout: { backgroundToken: '--atom-color-primary-subtle', gapToken: '--atom-space-4' },
  root: {
    component: 'container',
    props: { componentType: 'boxed', variant: 'standard' },
    layout: { direction: 'vertical', gapToken: '--atom-space-4' },
    slots: {
      default: [
        {
          component: 'card',
          props: { componentType: 'outlined', variant: 'elevated' },
          layout: { gapToken: '--atom-space-3', paddingToken: '--atom-space-4' },
          slots: {
            default: [
              { component: 'badge', props: { children: 'Active', variant: 'success' } },
              {
                component: 'button',
                props: { children: '저장하기', componentType: 'solid', size: 'md', variant: 'primary' },
                tokenRefs: ['--atom-color-primary', '--atom-radius-md'],
              },
            ],
          },
        },
      ],
    },
  },
};
