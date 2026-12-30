// Legacy spec normalization (UX overhaul A).
//
// Older tokens.json / *.atom.json files carry spellings the current
// gates reject outright — category aliases ("Forms", "Overlay"),
// component token bindings whose derived `targetVariable` cache drifted
// from the `$value` alias, and preset fontFamily strings with a missing
// quote. Each one used to block Figma Pull / sync entirely and force the
// designer to hand-edit JSON internals.
//
// Normalization is split in two on purpose:
//  - `normalizeLegacySpecDocument` runs on the in-memory parsed document
//    during reads, so Pull/studio work immediately, and reports every
//    change it made as a `LegacySpecFix`.
//  - Persisting those fixes to disk only happens through the explicit
//    Fix & Sync action (POST /api/studio/fix-legacy) or the existing
//    sync save path — a read never silently rewrites the user's file.

export interface LegacySpecFix {
  /** Dotted path inside tokens.json (or the spec field name). */
  path: string;
  from: string;
  to: string;
  /** Human-readable, designer-facing description of the change. */
  description: string;
}

const CATEGORY_ALIASES: Record<string, string> = {
  forms: 'Form',
  form: 'Form',
  overlay: 'Navigation',
  overlays: 'Navigation',
  navigation: 'Navigation',
  layouts: 'Layout',
  layout: 'Layout',
  feedbacks: 'Feedback',
  feedback: 'Feedback',
  datas: 'Data',
  data: 'Data',
};

/** Canonical category for a legacy alias, or null when already canonical/unknown. */
export function normalizeCategoryAlias(category: unknown): string | null {
  if (typeof category !== 'string') return null;
  const canonical = CATEGORY_ALIASES[category.trim().toLowerCase()];
  return canonical && canonical !== category ? canonical : null;
}

const GENERIC_FAMILIES = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy',
  'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded',
  'emoji', 'math', 'fangsong',
]);

/**
 * Repair one fontFamily stack: drop stray unbalanced quotes and quote
 * family names CSS cannot parse bare (leading digit, e.g. SAP's
 * "72 Brand Variable"). Returns null when nothing changes.
 */
export function normalizeFontFamily(value: unknown): string | string[] | null {
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((entry) => {
      const fixed = normalizeFontFamily(entry);
      if (fixed !== null && typeof fixed === 'string') {
        changed = true;
        return fixed;
      }
      return entry;
    });
    return changed ? (next as string[]) : null;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const families = value.split(',').map((raw) => {
    let family = raw.trim();
    const quoted =
      (family.startsWith("'") && family.endsWith("'") && family.length > 1) ||
      (family.startsWith('"') && family.endsWith('"') && family.length > 1);
    if (!quoted) {
      // Stray quote left from a hand edit: `72 Brand Variable'` or
      // `'72 Brand Variable`.
      family = family.replace(/^['"]+/, '').replace(/['"]+$/, '').trim();
      if (!family) return family;
      if (!GENERIC_FAMILIES.has(family.toLowerCase()) && /^[0-9]/.test(family)) {
        family = `'${family}'`;
      }
    }
    return family;
  });
  const next = families.filter(Boolean).join(', ');
  return next && next !== value ? next : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** palette leaf path ("palette.spacing.4") -> CSS variable ("--atom-space-4"). */
function paletteVariableByPath(palette: unknown): Map<string, string> {
  const map = new Map<string, string>();
  const walk = (node: unknown, trail: string[]) => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string' && node.variable.startsWith('--')) {
      map.set(`palette.${trail.join('.')}`, node.variable);
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || key === 'variable' || key === 'name') continue;
      walk(child, [...trail, key]);
    }
  };
  walk(palette, []);
  return map;
}

/** The CSS variable a binding $value points at, when it is an alias/var(). */
function variableForBindingValue(
  value: unknown,
  paletteVariables: Map<string, string>
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const alias = trimmed.match(/^\{\s*([^}]+?)\s*\}$/);
  if (alias) return paletteVariables.get(alias[1]) ?? null;
  const varRef = trimmed.match(/^var\(\s*(--[A-Za-z0-9-_]+)\s*(?:,[^)]*)?\)$/);
  if (varRef) return varRef[1];
  return null;
}

/**
 * Normalize a parsed tokens.json document in place and report every
 * change. Callers that only read pass a throwaway parse; the Fix & Sync
 * endpoint passes the document it is about to write back.
 */
export function normalizeLegacySpecDocument(doc: unknown): LegacySpecFix[] {
  const fixes: LegacySpecFix[] = [];
  if (!isRecord(doc)) return fixes;
  const paletteVariables = paletteVariableByPath(doc.palette);

  if (isRecord(doc.components)) {
    for (const [componentId, component] of Object.entries(doc.components)) {
      if (!isRecord(component)) continue;
      const category = normalizeCategoryAlias(component.category);
      if (category) {
        fixes.push({
          path: `components.${componentId}.category`,
          from: String(component.category),
          to: category,
          description: `${componentId} 카테고리 "${String(component.category)}" → "${category}"`,
        });
        component.category = category;
      }
      if (!isRecord(component.variables)) continue;
      for (const [variableId, variable] of Object.entries(component.variables)) {
        if (!isRecord(variable) || !isRecord(variable.tokens)) continue;
        for (const [key, token] of Object.entries(variable.tokens)) {
          if (!isRecord(token)) continue;
          // $value is the SSOT; targetVariable is a derived cache. When
          // they disagree (split/grid/stack gap left at --atom-space-2
          // after $value moved to spacing.4) the stale cache wins in
          // some emitters, so realign it to the alias.
          const expected = variableForBindingValue(token.$value, paletteVariables);
          if (expected && token.targetVariable !== expected) {
            fixes.push({
              path: `components.${componentId}.variables.${variableId}.tokens.${key}.targetVariable`,
              from: String(token.targetVariable ?? '(없음)'),
              to: expected,
              description: `${componentId} ${key} 토큰 연결을 $value 기준으로 정렬 (${String(token.targetVariable ?? '없음')} → ${expected})`,
            });
            token.targetVariable = expected;
          }
        }
      }
    }
  }

  const theme = isRecord(doc.theme) ? doc.theme : null;
  const presets = theme && isRecord(theme.presets) ? theme.presets : null;
  if (presets) {
    for (const [presetId, preset] of Object.entries(presets)) {
      if (!isRecord(preset)) continue;
      const fontFamily = normalizeFontFamily(preset.fontFamily);
      if (fontFamily !== null) {
        fixes.push({
          path: `theme.presets.${presetId}.fontFamily`,
          from: String(preset.fontFamily),
          to: Array.isArray(fontFamily) ? fontFamily.join(', ') : fontFamily,
          description: `${presetId} 테마 글꼴 이름 따옴표 정리`,
        });
        preset.fontFamily = fontFamily;
      }
    }
  }

  return fixes;
}

/** Component ids named by spec errors (`component "button" …`). */
export function invalidComponentIds(
  specErrors: Array<{ file: string; errors: string[] }>,
  components: Array<{ id: string; sourceFile?: string | null }> = []
): string[] {
  const ids = new Set<string>();
  // A renamed export registers under an id the file basename does not
  // reveal (Widget.tsx -> dashboard-card); the registry entry that
  // uses the source path names the real id to quarantine.
  const idBySourceFile = new Map<string, string>();
  for (const component of components) {
    if (component.sourceFile) {
      idBySourceFile.set(component.sourceFile.replace(/\\/g, '/'), component.id);
    }
  }
  for (const entry of specErrors) {
    const registeredId = idBySourceFile.get(entry.file.replace(/\\/g, '/'));
    if (registeredId) ids.add(registeredId);
    // A broken source file names no component id in its message; the
    // file basename is the id discovery would have registered.
    const base = entry.file.split('/').pop() ?? '';
    const stem = base.replace(/\.(atom\.json|tsx|jsx|ts|js)$/i, '');
    if (stem && !stem.includes('.') && stem !== 'tokens' && stem !== 'studio') {
      ids.add(
        stem
          .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
          .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
          .toLowerCase()
      );
    }
    for (const error of entry.errors) {
      for (const match of error.matchAll(/component "([a-z][a-z0-9-]*)"/g)) {
        ids.add(match[1]);
      }
    }
  }
  return [...ids].sort();
}
