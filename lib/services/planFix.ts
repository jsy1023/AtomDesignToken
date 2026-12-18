// Plan auto-fix: apply only safe, unambiguous rewrites to a composition
// plan request — the same safe mappings validation already reports
// (PascalCase/Figma component names, component-name aliases such as
// dialog->modal, var(--x) token refs, case-only enum
// values, text -> props.children) plus did-you-mean corrections where a
// single registered candidate is uniquely nearest. Anything ambiguous or
// off-system (raw values, invented components far from any registered id)
// is left untouched and reported by re-validation, never guessed.

import {
  COMPONENT_SIZES,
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
  const components = manifest.components ?? [];
  const byId = new Map(components.map((c) => [c.id, c]));
  const knownTokens = new Set(manifest.tokens?.ids ?? []);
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
      if (key.endsWith('Token')) {
        layout[key] = fixToken(value, keyPath);
      } else if (key in LAYOUT_ENUMS) {
        layout[key] = fixEnum(value, LAYOUT_ENUMS[key], keyPath, key);
      } else if (typeof value === 'string' && (value.startsWith('--') || value.startsWith('var(--'))) {
        // gap: "--atom-space-4" -> gapToken: "--atom-space-4" (token ref, safe)
        const tokenKey = `${key}Token`;
        if (!(tokenKey in layout)) {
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
    }
    const component = resolveComponent(node.component, path);
    if (component && node.component !== component.id) node.component = component.id;

    if (typeof node.text === 'string') {
      if (!isRecord(node.props)) node.props = {};
      if ((node.props as Record<string, unknown>).children === undefined) {
        (node.props as Record<string, unknown>).children = node.text;
        delete node.text;
        fixes.push({ path, code: 'text-fixed', message: 'node "text" -> props.children' });
      }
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
      if ('variable' in p) p.variable = fixEnum(p.variable, component.variants, `${path}.props.variable`, 'variant');
      if ('componentType' in p) p.componentType = fixEnum(p.componentType, component.types, `${path}.props.componentType`, 'type');
      if ('type' in p) p.type = fixEnum(p.type, component.types, `${path}.props.type`, 'type');
      if ('status' in p) p.status = fixEnum(p.status, component.statuses, `${path}.props.status`, 'status');
      if ('size' in p && COMPONENT_SIZES[component.id]) p.size = fixEnum(p.size, COMPONENT_SIZES[component.id], `${path}.props.size`, 'size');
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
