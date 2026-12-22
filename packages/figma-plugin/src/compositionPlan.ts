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
import { resolveTokenAlias, tokenSuffixCandidates } from './tokenAliases';
import { didYouMean } from './nameSuggestion';
import {
  isPlanDateString,
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  planHrefSchemeError,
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
// Semantic wrapper elements for Container/Layout `as`: sectioning and
// landmark tags only — interactive/void/script tags would break the
// wrapper contract and must never reach HTML codegen as a tag name.
const KNOWN_SEMANTIC_ELEMENTS = ['div', 'section', 'main', 'article', 'aside', 'nav', 'header', 'footer'];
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
        if (ref) out[key] = ref;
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
    if (props === undefined) return undefined;
    if (!isRecord(props)) {
      errors.push({ path, code: 'invalid-props', message: 'props must be an object' });
      return undefined;
    }
    const allowed = new Set([...(component.props ?? []), ...COMMON_PROPS]);
    const out: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(props)) {
      const keyPath = `${path}.${key}`;
      // data-* hooks (data-testid, analytics) are forwarded by every
      // React component (DataAttrs / native spread), so a plan may set
      // them on any component. Names stay lowercase-hyphenated like
      // real data attributes; data-atom-component is the HTML
      // emitter's own marker and cannot be overridden.
      if (key.startsWith('data-')) {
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
      if (key === 'className' && value) {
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
            ? '--atom-color-primary:Primary, --atom-spacing-4:Spacing 4'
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
        || (key === 'removable' && component.id === 'badge')) {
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
          out[key] = ids.join(',');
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
        } else {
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
            message: `prop "${key}" must be a CSS length like "20rem" or a token variable like "var(--atom-sidebar-width)"`,
            suggestion: `"${key}": "${key === 'width' ? '20rem' : '4.5rem'}"`,
          });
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
      if (typeof value === 'string') {
        if (value.startsWith('--')) {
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
      const count = parsed?.options?.length ?? 0;
      const ids = out.openIds.split(',').filter(Boolean);
      const beyond = ids.filter((id) => Number(id.slice('item-'.length)) > count);
      if (count === 0 || beyond.length > 0) {
        errors.push({
          path: `${path}.openIds`,
          code: 'invalid-prop-value',
          message: count === 0
            ? 'prop "openIds" needs accordion "items" to name'
            : `prop "openIds" names item(s) beyond the ${count} accordion items: ${beyond.join(', ')}`,
          suggestion: count === 0
            ? '"items": "제목:내용, 제목2:내용2", "openIds": "item-1"'
            : `"openIds": "item-${count}"`,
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
    }
    // Initial-value coherence: a default naming no option (or a
    // disabled one) selects nothing, and an out-of-range numeric
    // default is clamped — either way the generated screen differs
    // from the plan. Combobox is exempt: its value is free text.
    if (['select', 'radio', 'toggle-group', 'token-select'].includes(component.id)
      && typeof out.defaultValue === 'string' && typeof out.options === 'string') {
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
      const defaultValue = num('defaultValue');
      if (defaultValue !== undefined && (defaultValue < min || defaultValue > max)) {
        errors.push({
          path: `${path}.defaultValue`,
          code: 'invalid-prop-value',
          message: `prop "defaultValue" (${defaultValue}) is outside the min/max range (${min}-${max})`,
          suggestion: `"defaultValue": ${Math.min(Math.max(defaultValue, min), max)}`,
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
    if (component.id === 'stepper') {
      const current = num('current');
      const items = typeof out.items === 'string'
        ? parsePlanOptions(out.items, 'items', undefined, { allowHref: true }).options
        : null;
      const steps = items
        ? items.length
        : typeof out.children === 'string'
          ? out.children.split('/').map((s) => s.trim()).filter(Boolean).length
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

  const visit = (node: unknown, path: string, depth: number): CompositionNode | null => {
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
      return finishNode(component, merged, node, path, depth);
    }
    return finishNode(component, propsInput, node, path, depth);
  };

  const finishNode = (
    component: ManifestComponentLike,
    propsInput: unknown,
    node: Record<string, unknown>,
    path: string,
    depth: number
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
          .map((child, i) => visit(child, `${path}.children[${i}]`, depth + 1))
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
            .map((child, i) => visit(child, `${path}.slots.${slot}[${i}]`, depth + 1))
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
export function parseCompositionPlanJson(text: unknown): {
  request: unknown;
  error: CompositionIssue | null;
} {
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
    parsed = JSON.parse(text);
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
    const childPaths: string[] = [];
    const slotPlacements: { slot: string; childPaths: string[] }[] = [];
    const step: AssemblyStep = {
      path,
      componentId: node.component,
      figmaName: component ? figmaComponentSetName(component) : node.component,
      existingNodeId: match?.nodeId ?? null,
      action: match ? 'instantiate' : 'missing-report',
      variant: typeof node.props?.variant === 'string' ? node.props.variant : null,
      type:
        typeof node.props?.componentType === 'string'
          ? node.props.componentType
          : typeof node.props?.type === 'string'
            ? node.props.type
            : null,
      status: typeof node.props?.status === 'string' ? node.props.status : null,
      size: typeof node.props?.size === 'string' ? node.props.size : null,
      text: typeof node.props?.children === 'string' ? node.props.children : null,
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
  return {
    steps,
    missingComponentIds: [...missing].sort(),
    ready: missing.size === 0,
  };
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
  wanted: { variant?: string; type?: string; status?: string; size?: string }
): { index: number; matched: boolean } {
  const axes = Object.entries(wanted).filter(([, v]) => v) as [string, string][];
  if (names.length === 0) return { index: -1, matched: false };
  if (axes.length === 0) return { index: 0, matched: true };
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
      if (parsed.get(axis.toLowerCase()) === v || segments.includes(v)) score += 1;
    }
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return { index: best, matched: bestScore === axes.length };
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
