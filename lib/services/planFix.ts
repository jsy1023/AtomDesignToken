// Plan auto-fix: apply only safe, unambiguous rewrites to a composition
// plan request — the same safe mappings validation already reports
// (PascalCase/Figma component names, component-name aliases such as
// dialog->modal, var(--x) token refs, case-only enum
// values, text -> props.children) plus did-you-mean corrections where a
// single registered candidate is uniquely nearest. Anything ambiguous or
// off-system (raw values, invented components far from any registered id)
// is left untouched and reported by re-validation, never guessed.

import {
  componentPlanSizes,
  componentSupportsComponentType,
  componentSupportsVariable,
  GENERIC_COMPONENT_TYPES,
  LAYOUT_TOKEN_KEYS,
  REQUEST_KEYS,
  REQUEST_STRING_KEYS,
  resolveComponentAlias,
  resolveTokenAlias,
  validateCompositionRequest,
  type CompositionIssue,
  type ValidateAtomManifestOptions,
  type CompositionPlan,
  type CompositionReport,
} from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest, ManifestComponent } from './atomManifest';

export interface PlanFix {
  path: string;
  code: string;
  message: string;
}

export interface PlanFixResult {
  /** The fixed request (validated plan when ok, transformed request otherwise). */
  fixed: CompositionPlan | Record<string, unknown>;
  fixes: PlanFix[];
  /** Re-validation report of the fixed request. */
  report: CompositionReport;
  ok: boolean;
}

const COMMON_PROPS = ['variant', 'variable', 'componentType', 'type', 'size', 'status', 'children', 'className'];
const LAYOUT_ENUMS: Record<string, string[]> = {
  direction: ['vertical', 'horizontal'],
  align: ['start', 'center', 'end', 'stretch'],
  justify: ['start', 'center', 'end', 'space-between'],
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

/**
 * The uniquely nearest candidate, or null when none is near enough or two
 * candidates tie — auto-fix never guesses between equals.
 */
export function uniqueNearest(input: string, candidates: Iterable<string>): string | null {
  const a = input.toLowerCase();
  let best: string | null = null;
  let bestDist = Infinity;
  let tied = false;
  for (const candidate of candidates) {
    const b = candidate.toLowerCase();
    const raw = editDistance(a, b);
    const dist = b.startsWith(a) || a.startsWith(b) ? Math.min(raw, 2) : raw;
    if (dist < bestDist) { bestDist = dist; best = candidate; tied = false; }
    else if (dist === bestDist && candidate !== best) tied = true;
  }
  const threshold = Math.max(2, Math.floor(a.length / 3));
  return best !== null && !tied && bestDist <= threshold ? best : null;
}

export function fixCompositionPlan(
  request: unknown,
  manifest: AtomManifest,
  options?: ValidateAtomManifestOptions,
): PlanFixResult {
  const fixes: PlanFix[] = [];
  // The manifest is untrusted at the CLI boundary (raw JSON.parse of a
  // project file): {"components":"x"} or {"components":[null]} used to
  // crash here with a raw TypeError before re-validation could report
  // invalid-manifest like `plan --check` does. Normalize to the shape
  // the fixer reads; anything dropped is still named by the
  // re-validation report below, never silently treated as registered.
  const stringArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const rawManifest: Record<string, unknown> = isRecord(manifest) ? manifest : {};
  const components = (Array.isArray(rawManifest.components) ? rawManifest.components : [])
    .filter((c): c is Record<string, unknown> => isRecord(c) && typeof c.id === 'string' && !!c.id)
    .map((c) => ({
      ...c,
      id: c.id as string,
      props: stringArray(c.props),
      variants: stringArray(c.variants),
      types: stringArray(c.types),
      statuses: stringArray(c.statuses),
      slots: stringArray(c.slots),
      planAxes: isRecord(c.planAxes) && Array.isArray(c.planAxes.sizes)
        ? { ...c.planAxes, sizes: stringArray(c.planAxes.sizes) }
        : undefined,
    })) as unknown as ManifestComponent[];
  const byId = new Map(components.map((c) => [c.id, c]));
  const rawTokens = isRecord(rawManifest.tokens) ? rawManifest.tokens : {};
  const knownTokens = new Set(stringArray(rawTokens.ids));
  const clone: unknown = JSON.parse(JSON.stringify(request ?? null));

  const fixToken = (raw: unknown, path: string): unknown => {
    if (typeof raw !== 'string') return raw;
    let ref = raw.trim();
    // Same alias table validation uses: spacing-4 / color.primary /
    // blue.600 / var(--x) repair to the one registered token they name.
    const alias = knownTokens.has(ref) ? null : resolveTokenAlias(ref, knownTokens);
    if (alias) ref = alias;
    else {
      // Typo inside var(--atom-color-primar): unwrap so the unique
      // nearest-candidate repair below can still see the bare id.
      const varMatch = ref.match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/);
      if (varMatch) ref = varMatch[1];
    }
    if (ref.startsWith('--') && !knownTokens.has(ref)) {
      const near = uniqueNearest(ref, knownTokens);
      if (near) ref = near;
    }
    if (ref !== raw) fixes.push({ path, code: 'token-fixed', message: `token ref "${raw}" -> "${ref}"` });
    return ref;
  };

  const fixEnum = (value: unknown, known: string[] | undefined, path: string, label: string): unknown => {
    if (typeof value !== 'string' || !known || known.length === 0 || known.includes(value)) return value;
    const caseMatch = known.find((k) => k.toLowerCase() === value.toLowerCase());
    const fixed = caseMatch ?? uniqueNearest(value, known);
    if (fixed && fixed !== value) {
      fixes.push({ path, code: `${label}-fixed`, message: `${label} "${value}" -> "${fixed}"` });
      return fixed;
    }
    return value;
  };

  const fixLayout = (layout: unknown, path: string): void => {
    if (!isRecord(layout)) return;
    for (const [key, value] of Object.entries(layout)) {
      const keyPath = `${path}.${key}`;
      if (LAYOUT_TOKEN_KEYS.includes(key)) {
        layout[key] = fixToken(value, keyPath);
      } else if (key.endsWith('Token')) {
        // Codegen cannot emit this key, so it never reached a generated
        // screen; removing it (reported) keeps the output identical.
        delete layout[key];
        fixes.push({ path: keyPath, code: 'layout-key-fixed', message: `removed unsupported layout token key "${key}" (only ${LAYOUT_TOKEN_KEYS.join('/')} reach generated screens)` });
      } else if (key in LAYOUT_ENUMS) {
        layout[key] = fixEnum(value, LAYOUT_ENUMS[key], keyPath, key);
      } else if (typeof value === 'string' && (value.startsWith('--') || value.startsWith('var(--'))) {
        // gap: "--atom-space-4" -> gapToken: "--atom-space-4" (token ref, safe).
        // Only for supported keys: margin -> marginToken would rename into
        // a key validation now rejects and codegen drops.
        const tokenKey = `${key}Token`;
        if (LAYOUT_TOKEN_KEYS.includes(tokenKey) && !(tokenKey in layout)) {
          layout[tokenKey] = fixToken(value, `${path}.${tokenKey}`);
          delete layout[key];
          fixes.push({ path: keyPath, code: 'layout-key-fixed', message: `layout "${key}" -> "${tokenKey}"` });
        }
      }
    }
  };

  const resolveComponent = (raw: unknown, path: string): ManifestComponent | null => {
    if (typeof raw !== 'string' || !raw) return null;
    const exact = byId.get(raw);
    if (exact) return exact;
    const mapped = components.find(
      (c) => c.id.toLowerCase() === raw.toLowerCase() || c.figma?.componentSetName === raw || c.name === raw
    );
    const nearId =
      mapped?.id ??
      resolveComponentAlias(raw, byId.keys()) ??
      uniqueNearest(raw, components.map((c) => c.id));
    if (nearId) {
      fixes.push({ path, code: 'component-fixed', message: `component "${raw}" -> "${nearId}"` });
      return byId.get(nearId) ?? null;
    }
    return null;
  };

  const visit = (node: unknown, path: string): void => {
    if (!isRecord(node)) return;
    if (node.component === undefined && typeof node.componentId === 'string') {
      node.component = node.componentId;
      delete node.componentId;
      fixes.push({ path, code: 'component-key-fixed', message: '"componentId" -> "component"' });
    } else if (node.component !== undefined && node.componentId !== undefined) {
      // Validation rejects a componentId naming another component; the
      // explicit "component" wins, so removing the alias is the safe fix.
      delete node.componentId;
      fixes.push({ path: `${path}.componentId`, code: 'component-key-fixed', message: 'removed "componentId" ("component" already names the component)' });
    }
    const component = resolveComponent(node.component, path);
    if (component && node.component !== component.id) node.component = component.id;

    if (typeof node.text === 'string') {
      if (!isRecord(node.props)) node.props = {};
      if ((node.props as Record<string, unknown>).children === undefined) {
        (node.props as Record<string, unknown>).children = node.text;
        delete node.text;
        fixes.push({ path, code: 'text-fixed', message: 'node "text" -> props.children' });
      } else {
        delete node.text;
        fixes.push({ path: `${path}.text`, code: 'text-fixed', message: 'removed "text" (props.children already sets the label)' });
      }
    } else if (node.text !== undefined) {
      delete node.text;
      fixes.push({ path: `${path}.text`, code: 'text-fixed', message: 'removed invalid "text" (must be a string)' });
    }

    if (component && isRecord(node.props)) {
      const allowed = new Set([...(component.props ?? []), ...COMMON_PROPS]);
      for (const key of Object.keys(node.props)) {
        if (!allowed.has(key)) {
          const near = uniqueNearest(key, allowed);
          if (near && !(near in node.props)) {
            node.props[near] = node.props[key];
            delete node.props[key];
            fixes.push({ path: `${path}.props.${key}`, code: 'prop-fixed', message: `prop "${key}" -> "${near}"` });
          }
        }
      }
      const p = node.props;
      if ('variant' in p) p.variant = fixEnum(p.variant, component.variants, `${path}.props.variant`, 'variant');
      if ('variable' in p && !componentSupportsVariable(component) && !('variant' in p)) {
        // No variable prop on this component: the design axis is variant,
        // and the value already names a variant, so renaming is safe.
        p.variant = fixEnum(p.variable, component.variants, `${path}.props.variable`, 'variant');
        delete p.variable;
        fixes.push({ path: `${path}.props.variable`, code: 'prop-fixed', message: 'prop "variable" -> "variant"' });
      } else if ('variable' in p) {
        p.variable = fixEnum(p.variable, component.variants, `${path}.props.variable`, 'variant');
      }
      // Unsupported/generic componentType carries no design intent (React
      // codegen dropped it, HTML emitted a dead class), so removing it is
      // the safe fix; a real type value is enum-fixed as before.
      for (const key of ['componentType', 'type'] as const) {
        if (!(key in p)) continue;
        if (!componentSupportsComponentType(component)
          || (typeof p[key] === 'string' && GENERIC_COMPONENT_TYPES.has(p[key] as string))) {
          delete p[key];
          fixes.push({ path: `${path}.props.${key}`, code: 'prop-fixed', message: `removed unsupported prop "${key}"` });
        } else {
          p[key] = fixEnum(p[key], component.types, `${path}.props.${key}`, 'type');
        }
      }
      // `type`/`componentType` and `variable`/`variant` are one design
      // axis each; validation rejects conflicting values, and the
      // canonical spelling wins, so removing the alias is the safe fix —
      // but only where the alias spelling is itself supported. An
      // unsupported `variable` next to `variant` (e.g. tabs) stays an
      // error: which value the author meant is a guess (planAxisSupport).
      const aliasSupported = {
        type: componentSupportsComponentType(component),
        variable: componentSupportsVariable(component),
      };
      for (const [alias, canonical] of [['type', 'componentType'], ['variable', 'variant']] as const) {
        if (alias in p && canonical in p && aliasSupported[alias]) {
          delete p[alias];
          fixes.push({ path: `${path}.props.${alias}`, code: 'prop-fixed', message: `removed "${alias}" ("${canonical}" already sets the design axis)` });
        }
      }
      // Same safe removal for the other unsupported axes: validation
      // rejects status/size where the component has no such prop and
      // tells the author to remove them, so --fix removing them carries
      // no design intent (React codegen dropped them anyway).
      if ('status' in p) {
        if (!component.statuses || component.statuses.length === 0) {
          delete p.status;
          fixes.push({ path: `${path}.props.status`, code: 'prop-fixed', message: 'removed unsupported prop "status"' });
        } else {
          p.status = fixEnum(p.status, component.statuses, `${path}.props.status`, 'status');
        }
      }
      if ('size' in p) {
        if (!componentPlanSizes(component)) {
          delete p.size;
          fixes.push({ path: `${path}.props.size`, code: 'prop-fixed', message: 'removed unsupported prop "size"' });
        } else {
          p.size = fixEnum(p.size, componentPlanSizes(component), `${path}.props.size`, 'size');
        }
      }
      // A local component's recorded prop contract (literal options /
      // primitive types) is enforced by validation, so --fix must speak
      // it too: case-only option spellings and unambiguous scalar
      // spellings ("12000" for number, "true" for boolean, 12000 for
      // string) are the same safe rewrites as variant casing. Values
      // with no such spelling ("만원", "yes", "warm") stay errors.
      const numericString = (value: unknown): number | null => {
        if (typeof value !== 'string') return null;
        const trimmed = value.trim();
        if (!/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(trimmed)) return null;
        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : null;
      };
      for (const key of Object.keys(p)) {
        const options = component.propOptions?.[key];
        if (Array.isArray(options) && options.length > 0 && !options.includes(p[key] as never)) {
          const stringOptions = options.filter((o): o is string => typeof o === 'string');
          if (typeof p[key] === 'string' && stringOptions.length > 0) {
            p[key] = fixEnum(p[key], stringOptions, `${path}.props.${key}`, key);
          }
          if (!options.includes(p[key] as never)) {
            const asNumber = numericString(p[key]);
            const coerced = asNumber !== null && options.includes(asNumber as never)
              ? asNumber
              : (p[key] === 'true' || p[key] === 'false') && options.includes((p[key] === 'true') as never)
                ? p[key] === 'true'
                : undefined;
            if (coerced !== undefined) {
              fixes.push({ path: `${path}.props.${key}`, code: `${key}-fixed`, message: `${key} ${JSON.stringify(p[key])} -> ${JSON.stringify(coerced)}` });
              p[key] = coerced;
            }
          }
          continue;
        }
        const declared = component.propTypes?.[key];
        const types = Array.isArray(declared) ? declared : declared ? [declared] : [];
        if (types.length === 0 || types.includes(typeof p[key] as never)) continue;
        let coerced: string | number | boolean | undefined;
        if (types.includes('number')) coerced = numericString(p[key]) ?? undefined;
        if (coerced === undefined && types.includes('boolean') && (p[key] === 'true' || p[key] === 'false')) {
          coerced = p[key] === 'true';
        }
        if (coerced === undefined && types.length === 1 && types[0] === 'string'
          && (typeof p[key] === 'number' || typeof p[key] === 'boolean')) {
          coerced = String(p[key]);
        }
        if (coerced !== undefined) {
          fixes.push({ path: `${path}.props.${key}`, code: `${key}-fixed`, message: `${key} ${JSON.stringify(p[key])} -> ${JSON.stringify(coerced)}` });
          p[key] = coerced;
        }
      }
      for (const [key, value] of Object.entries(p)) {
        if (typeof value === 'string' && (value.startsWith('--') || value.startsWith('var(--'))) {
          p[key] = fixToken(value, `${path}.props.${key}`);
        }
      }
    }

    fixLayout(node.layout, `${path}.layout`);
    if (Array.isArray(node.tokenRefs)) {
      node.tokenRefs = node.tokenRefs.map((ref, i) => fixToken(ref, `${path}.tokenRefs[${i}]`));
    }
    if (Array.isArray(node.children)) node.children.forEach((child, i) => visit(child, `${path}.children[${i}]`));
    if (isRecord(node.slots)) {
      for (const slot of Object.keys(node.slots)) {
        let target = slot;
        if (component && component.slots && !component.slots.includes(slot)) {
          const near = uniqueNearest(slot, component.slots);
          if (near && !(near in node.slots)) {
            node.slots[near] = node.slots[slot];
            delete node.slots[slot];
            target = near;
            fixes.push({ path: `${path}.slots.${slot}`, code: 'slot-fixed', message: `slot "${slot}" -> "${near}"` });
          }
        }
        const nodes = node.slots[target];
        if (Array.isArray(nodes)) nodes.forEach((child, i) => visit(child, `${path}.slots.${target}[${i}]`));
      }
    }
  };

  if (isRecord(clone)) {
    if (isRecord(clone.root)) {
      // Top-level keys validation now rejects: rename a uniquely-near typo
      // (descripton -> description), otherwise remove and report — the
      // normalized plan dropped them silently before.
      for (const key of Object.keys(clone)) {
        if (REQUEST_KEYS.includes(key)) continue;
        const near = uniqueNearest(key, REQUEST_KEYS);
        if (near && !(near in clone)) {
          clone[near] = clone[key];
          delete clone[key];
          fixes.push({ path: key, code: 'request-key-fixed', message: `request key "${key}" -> "${near}"` });
        } else {
          delete clone[key];
          fixes.push({ path: key, code: 'request-key-fixed', message: `removed unknown request key "${key}"` });
        }
      }
      for (const key of REQUEST_STRING_KEYS) {
        const value = clone[key];
        if (value !== undefined && (typeof value !== 'string' || !value.trim())) {
          delete clone[key];
          fixes.push({ path: key, code: 'request-key-fixed', message: `removed invalid "${key}" (must be a non-empty string)` });
        }
      }
      if (typeof clone.title === 'string') {
        if (clone.name === undefined) {
          clone.name = clone.title;
          fixes.push({ path: 'title', code: 'request-key-fixed', message: 'request key "title" -> "name"' });
        } else {
          fixes.push({ path: 'title', code: 'request-key-fixed', message: 'removed "title" ("name" already sets the plan name)' });
        }
        delete clone.title;
      }
      fixLayout(clone.layout, 'layout');
      if (Array.isArray(clone.tokenRefs)) {
        clone.tokenRefs = clone.tokenRefs.map((ref, i) => fixToken(ref, `tokenRefs[${i}]`));
      }
      visit(clone.root, 'root');
    } else {
      visit(clone, 'root');
    }
  }

  const { plan, report } = validateCompositionRequest(clone, manifest, options);
  return {
    fixed: plan ?? (isRecord(clone) ? clone : {}),
    fixes,
    report,
    ok: report.ok,
  };
}

export function formatPlanFixLines(result: PlanFixResult, outPath: string): string[] {
  const lines: string[] = [];
  lines.push(result.ok
    ? `✅ plan 자동 수정 완료 · 수정 ${result.fixes.length}건`
    : `⚠️ plan 자동 수정 ${result.fixes.length}건 적용, 남은 오류 ${result.report.errors.length}건`);
  for (const fix of result.fixes) lines.push(`  🔧 ${fix.path}: ${fix.message}`);
  for (const error of result.report.errors as CompositionIssue[]) {
    lines.push(`  ❌ ${error.path} [${error.code}] ${error.message}`);
    if (error.suggestion) lines.push(`     ↳ 제안: ${error.suggestion}`);
  }
  lines.push(`📄 고정된 plan 저장: ${outPath}`);
  return lines;
}
