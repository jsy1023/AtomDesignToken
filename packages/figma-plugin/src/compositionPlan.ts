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
  type ExistingFigmaComponent,
  type ManifestComponentLike,
} from './manifestSync';
import { resolveComponentAlias } from './componentAliases';
import { resolveTokenAlias, tokenSuffixCandidates } from './tokenAliases';
import { didYouMean } from './nameSuggestion';
import { parsePlanOptions, PLAN_OPTIONS_EXAMPLE } from './planOptions';

export { nearestName } from './nameSuggestion';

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
const KNOWN_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'];
const KNOWN_INPUT_TYPES = ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date', 'time', 'datetime-local', 'month', 'week'];
const KNOWN_BUTTON_TYPES = ['button', 'submit', 'reset'];
const NODE_KEYS = ['component', 'componentId', 'props', 'layout', 'tokenRefs', 'children', 'slots', 'text'];
const LAYOUT_ENUMS: Record<string, string[]> = {
  direction: ['vertical', 'horizontal'],
  align: ['start', 'center', 'end', 'stretch'],
  justify: ['start', 'center', 'end', 'space-between'],
};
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
  manifestInput: unknown
): CompositionResult {
  const errors: CompositionIssue[] = [];
  const mappings: CompositionIssue[] = [];
  const usedComponentCounts = new Map<string, number>();
  const usedTokens = new Set<string>();
  let nodeCount = 0;

  const manifestResult = validateAtomManifest(manifestInput);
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
      if (key.endsWith('Token')) {
        const ref = resolveToken(value, keyPath);
        if (ref) out[key] = ref;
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
              ? `raw layout value ${JSON.stringify(value)} is not allowed; use a token reference (e.g. "${key}Token": "--atom-space-4")`
              : `unknown layout key "${key}"; use direction/align/justify or a *Token reference`,
          suggestion: `"${key}Token": "--atom-space-4"`,
        });
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };

  const validateProps = (
    props: unknown,
    component: ManifestComponentLike,
    path: string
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
      if (key === 'variant' || key === 'variable') {
        const resolved = resolveEnum(value, component.variants, keyPath, 'variant', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'componentType' || key === 'type') {
        const resolved = resolveEnum(value, component.types, keyPath, 'type', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'status') {
        const resolved = resolveEnum(value, component.statuses, keyPath, 'status', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'size') {
        const resolved = resolveEnum(value, KNOWN_SIZES, keyPath, 'size', component.id);
        if (resolved !== null) out[key] = resolved;
        continue;
      }
      if (key === 'options') {
        const parsed = parsePlanOptions(value);
        if (parsed.error) {
          errors.push({ path: keyPath, code: 'invalid-options', message: parsed.error, suggestion: `"options": "${PLAN_OPTIONS_EXAMPLE}"` });
        } else {
          out[key] = value as string;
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
    const props = validateProps(propsInput, component, `${path}.props`);
    if (props) out.props = props;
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
    name: typeof req.name === 'string' && req.name ? req.name : 'Composition',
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
