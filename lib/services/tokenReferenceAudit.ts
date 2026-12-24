// SSOT reference audit: every whole-value DTCG alias (`{palette.color.blue.600}`)
// in tokens/tokens.json must resolve to a real token, without cycles.
//
// A typo'd alias used to pass every gate: manifest + AI instructions
// regenerated around it, `check` exited 0, doctor's contrast pairs
// silently shrank, and the Figma variables export emitted the literal
// "{palette.color.blue.999}" as a color value for the designer to import.
// TokenReferenceResolver.findUnresolvedAliases existed but nothing called
// it, and its index only covered palette + theme.semantic. This audit
// walks the whole document (palette, semantic, presets, component
// bindings, composite typography fields) against a full $value index.

export interface UnresolvedTokenReference {
  /** Dotted location of the alias, e.g. theme.semantic.info.$value */
  location: string;
  /** The alias as written, e.g. {palette.color.blue.999} */
  alias: string;
  reason: 'missing' | 'cycle';
}

const ALIAS_PATTERN = /^\{([^}]+)\}$/;
// Preset fields that hold an alias outside a $value leaf.
const ALIAS_FIELDS = new Set(['brandColor', 'borderRadius', 'fontFamily']);
// Raw CSS-variable references (`--atom-color-primary`, also inside
// var()/calc()) are the other reference form in the SSOT: component
// token $values, preset/component targetVariable, and property
// defaultPaletteId. A typo there compiled to var(--atom-color-nope)
// and passed check/doctor/Figma export while the declaration was
// invalid at runtime. Only the --atom- namespace is ours to resolve;
// external variables (--brand-*) belong to the consumer.
const VARIABLE_REF_PATTERN = /--atom-[A-Za-z0-9_-]+/g;
const VARIABLE_REF_FIELDS = new Set(['targetVariable', 'defaultPaletteId']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function findUnresolvedTokenReferences(ssot: unknown): UnresolvedTokenReference[] {
  if (!isRecord(ssot)) return [];
  const byPath = new Map<string, unknown>();
  const index = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node) byPath.set(trail.join('.'), node.$value);
    for (const [key, child] of Object.entries(node)) index(child, [...trail, key]);
  };
  index(ssot, []);

  // Declared variables: every `variable` leaf, plus the component-token
  // variables the compiler generates (--atom-<component>-<variable>-<prop>
  // for components.*.variables.*.tokens.*), which are real CSS variables
  // even though no leaf declares them.
  const declaredVariables = new Set<string>();
  const collectDeclared = (node: unknown): void => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string') declaredVariables.add(node.variable.trim());
    for (const child of Object.values(node)) collectDeclared(child);
  };
  collectDeclared(ssot);
  if (isRecord(ssot.components)) {
    for (const [componentId, component] of Object.entries(ssot.components)) {
      if (!isRecord(component) || !isRecord(component.variables)) continue;
      for (const [variableId, variable] of Object.entries(component.variables)) {
        if (!isRecord(variable) || !isRecord(variable.tokens)) continue;
        for (const prop of Object.keys(variable.tokens)) {
          declaredVariables.add(`--atom-${componentId}-${variableId}-${prop}`);
        }
      }
    }
  }

  const issues: UnresolvedTokenReference[] = [];
  const checkVariableRefs = (location: string, candidate: unknown): void => {
    if (typeof candidate !== 'string') return;
    const seen = new Set<string>();
    for (const match of candidate.matchAll(VARIABLE_REF_PATTERN)) {
      const ref = match[0].replace(/-+$/, '');
      if (seen.has(ref) || declaredVariables.has(ref)) continue;
      seen.add(ref);
      issues.push({ location, alias: ref, reason: 'missing' });
    }
  };
  const check = (location: string, candidate: unknown): void => {
    if (typeof candidate !== 'string') return;
    const match = candidate.trim().match(ALIAS_PATTERN);
    if (!match) return;
    const seen = new Set<string>();
    let ref = match[1].trim();
    for (;;) {
      if (seen.has(ref)) {
        issues.push({ location, alias: candidate.trim(), reason: 'cycle' });
        return;
      }
      seen.add(ref);
      if (!byPath.has(ref)) {
        issues.push({ location, alias: candidate.trim(), reason: 'missing' });
        return;
      }
      const next = byPath.get(ref);
      const nextMatch = typeof next === 'string' ? next.trim().match(ALIAS_PATTERN) : null;
      if (!nextMatch) return;
      ref = nextMatch[1].trim();
    }
  };

  const walkValue = (value: unknown, location: string): void => {
    if (typeof value === 'string') {
      check(location, value);
      checkVariableRefs(location, value);
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => walkValue(item, `${location}.${i}`));
    } else if (isRecord(value)) {
      for (const [key, child] of Object.entries(value)) walkValue(child, `${location}.${key}`);
    }
  };

  const walk = (node: unknown, trail: string[]): void => {
    if (Array.isArray(node)) {
      // e.g. components.*.properties[] carries defaultPaletteId.
      node.forEach((item, i) => walk(item, [...trail, String(i)]));
      return;
    }
    if (!isRecord(node)) return;
    for (const [key, child] of Object.entries(node)) {
      const location = [...trail, key].join('.');
      if (key === '$value') {
        walkValue(child, location);
      } else if (ALIAS_FIELDS.has(key)) {
        check(location, child);
        checkVariableRefs(location, child);
      } else if (VARIABLE_REF_FIELDS.has(key)) {
        checkVariableRefs(location, child);
      } else {
        walk(child, [...trail, key]);
      }
    }
  };
  walk(ssot, []);
  return issues;
}

export function formatUnresolvedTokenReferenceLines(issues: UnresolvedTokenReference[]): string[] {
  return issues.map((issue) =>
    issue.reason === 'cycle'
      ? `${issue.location}: 참조 순환 ${issue.alias}`
      : `${issue.location}: 존재하지 않는 토큰 참조 ${issue.alias}`);
}

export interface UnknownActiveTheme {
  /** theme.activeThemeId as written, e.g. dark-cybr */
  activeThemeId: string;
}

/**
 * theme.activeThemeId is a reference into theme.presets, but nothing
 * resolved it: a typo (dark-cyber -> dark-cybr) or a renamed/deleted
 * preset compiled and checked clean while the :root default silently
 * fell back from the active preset to the semantic base — a dark theme
 * quietly rendering light — and the Figma export followed the base too.
 * An absent/empty activeThemeId is the legitimate no-preset state.
 */
export function findUnknownActiveTheme(ssot: unknown): UnknownActiveTheme | null {
  if (!isRecord(ssot) || !isRecord(ssot.theme)) return null;
  const activeThemeId = ssot.theme.activeThemeId;
  if (typeof activeThemeId !== 'string' || !activeThemeId.trim()) return null;
  const presets = isRecord(ssot.theme.presets) ? ssot.theme.presets : {};
  return activeThemeId in presets ? null : { activeThemeId };
}

export function formatUnknownActiveThemeLine(issue: UnknownActiveTheme): string {
  return `theme.activeThemeId: 존재하지 않는 테마 프리셋 "${issue.activeThemeId}" (theme.presets에 없음 — 활성 테마가 조용히 빠집니다)`;
}
