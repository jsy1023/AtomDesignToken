// Figma variables export (W3C DTCG JSON).
//
// Emits the SSOT tokens that carry a CSS `variable` as a clean DTCG
// document Figma variable importers (and Tokens Studio) can consume:
// references like {palette.color.blue.500} are resolved to concrete
// values (primary stays whatever the SSOT says — export never changes
// design values), composite typography values are resolved recursively,
// and each token records its Figma variable name + CSS variable under
// $extensions so the round trip back to code stays unambiguous.

export interface DtcgToken {
  $value: unknown;
  $type: string;
  $description?: string;
  $extensions: {
    'com.figma': { variableName: string };
    'com.atomsystem': { cssVariable: string; sourcePath: string };
  };
}

export interface FigmaVariablesExport {
  $schema: string;
  name: string;
  tokens: Record<string, DtcgToken>;
  /** CSS variables exported, sorted. */
  exported: string[];
  /** Tokens skipped because they carry no CSS variable (presets, component internals). */
  skipped: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function lookupPath(root: Record<string, unknown>, dotted: string): unknown {
  let node: unknown = root;
  for (const part of dotted.split('.')) {
    if (!isRecord(node)) return undefined;
    node = node[part];
  }
  return node;
}

/** Resolves {a.b.c} references (whole-value and inside composites). */
export function resolveTokenValue(value: unknown, root: Record<string, unknown>, seen = new Set<string>()): unknown {
  if (typeof value === 'string') {
    const match = value.match(/^\{([^}]+)\}$/);
    if (!match) return value;
    const ref = match[1];
    if (seen.has(ref)) return value; // cycle: leave as-is rather than loop
    const target = lookupPath(root, ref);
    if (isRecord(target) && '$value' in target) {
      return resolveTokenValue(target.$value, root, new Set([...seen, ref]));
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => resolveTokenValue(v, root, seen));
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveTokenValue(v, root, seen)]));
  }
  return value;
}

export function exportFigmaVariables(ssot: unknown): FigmaVariablesExport {
  const root = isRecord(ssot) ? ssot : {};
  const tokens: Record<string, DtcgToken> = {};
  let skipped = 0;
  const walk = (node: unknown, trail: string[]) => {
    if (!isRecord(node)) return;
    if ('$value' in node) {
      const variable = typeof node.variable === 'string' ? node.variable : null;
      if (!variable || typeof node.$type !== 'string') {
        skipped += 1;
      } else if (!(variable in tokens)) {
        tokens[variable] = {
          $value: resolveTokenValue(node.$value, root),
          $type: node.$type,
          ...(typeof node.$description === 'string' ? { $description: node.$description } : {}),
          $extensions: {
            'com.figma': { variableName: variable.replace(/^--/, '').replace(/-/g, '/') },
            'com.atomsystem': { cssVariable: variable, sourcePath: trail.join('.') },
          },
        };
      }
      // Nested state tokens (hover/subtle) live beside $value; keep walking.
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || key === 'variable' || key === 'name') continue;
      walk(child, [...trail, key]);
    }
  };
  walk(root, []);
  const exported = Object.keys(tokens).sort();
  const sorted = Object.fromEntries(exported.map((k) => [k, tokens[k]]));
  return {
    $schema: 'https://design-tokens.github.io/community-group/format/',
    name: typeof root.name === 'string' ? root.name : 'AtomSystem',
    tokens: sorted,
    exported,
    skipped,
  };
}
