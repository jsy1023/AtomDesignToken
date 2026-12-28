// Figma variables export (W3C DTCG JSON).
//
// Emits the SSOT tokens that carry a CSS `variable` as a clean DTCG
// document Figma variable importers (and Tokens Studio) can consume:
// references like {palette.color.blue.500} are resolved to concrete
// values (primary stays whatever the SSOT says — export never changes
// design values), composite typography values are resolved recursively,
// and each token records its Figma variable name + CSS variable under
// $extensions so the round trip back to code stays unambiguous.
//
// The compiled CSS overlays the active theme preset on :root, so the
// export must too: reading only theme.semantic handed Figma the light
// base palette after `theme --set=<dark preset>` — the prototype the
// designer approved and the variables they imported disagreed silently.
import {
  accessibleAccentText,
  accessibleTextColor,
  accentTextBackgrounds,
  mixHex,
  parseCssColor,
  pickOnPrimaryColor,
} from './tokenContrast';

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


/**
 * Overlay the active preset exactly as buildPresetCssVars does for the
 * compiled CSS (same fallbacks and derived on-fill/accent colors), limited
 * to variables the export already carries. color-mix hover/subtle become
 * concrete hex / 12%-alpha hex, which is what a Figma variable can hold.
 */
function applyActivePreset(root: Record<string, unknown>, tokens: Record<string, DtcgToken>): void {
  const theme = isRecord(root.theme) ? root.theme : {};
  const presetId = typeof theme.activeThemeId === 'string' ? theme.activeThemeId : '';
  const presets = isRecord(theme.presets) ? theme.presets : {};
  const preset = isRecord(presets[presetId]) ? (presets[presetId] as Record<string, unknown>) : null;
  if (!preset) return;
  const t = isRecord(preset.tokens) ? preset.tokens : {};
  const value = (key: string): string => {
    const node = t[key];
    const raw = isRecord(node) ? node.$value : key === 'primary' ? preset.brandColor : undefined;
    const resolved = resolveTokenValue(raw, root);
    return typeof resolved === 'string' && !resolved.startsWith('{') ? resolved : '';
  };
  const set = (variable: string, next: string, sourceKey: string) => {
    if (!next || !tokens[variable]) return;
    tokens[variable] = {
      ...tokens[variable],
      $value: next,
      $extensions: {
        ...tokens[variable].$extensions,
        'com.atomsystem': {
          cssVariable: variable,
          sourcePath: `theme.presets.${presetId}.tokens.${sourceKey}`,
        },
      },
    };
  };
  const bgPrimary = value('bgPrimary');
  const bgSecondary = value('bgSecondary');
  const surfaces = [bgPrimary, bgSecondary].filter(Boolean);
  const onFill = (variable: string, fill: string, sourceKey: string) => {
    if (parseCssColor(fill)) set(variable, pickOnPrimaryColor(fill), sourceKey);
  };
  const accent = (variable: string, fill: string, sourceKey: string) => {
    if (parseCssColor(fill) && surfaces.length) {
      set(variable, accessibleAccentText(fill, accentTextBackgrounds(fill, surfaces)), sourceKey);
    }
  };

  const primary = value('primary');
  set('--atom-color-primary', primary, 'primary');
  onFill('--atom-text-on-primary', primary, 'primary');
  accent('--atom-text-primary-accent', primary, 'primary');
  set('--atom-color-primary-hover', value('primaryHover'), 'primaryHover');
  set('--atom-color-primary-subtle', value('primaryLight'), 'primaryLight');
  set('--atom-color-secondary', value('secondary') || bgSecondary, 'secondary');
  set('--atom-color-secondary-hover', value('secondaryHover') || value('borderStrong'), 'secondaryHover');
  set('--atom-color-secondary-subtle', value('secondaryLight') || bgSecondary, 'secondaryLight');
  set('--atom-bg-primary', bgPrimary, 'bgPrimary');
  // Inverse text sits on textPrimary surfaces; compiled CSS emits the
  // preset background for it, so Figma must not keep the base white
  // (white-on-white in dark presets).
  set('--atom-text-inverse', bgPrimary, 'bgPrimary');
  set('--atom-bg-secondary', bgSecondary, 'bgSecondary');
  set('--atom-bg-surface', bgSecondary, 'bgSecondary');
  set('--atom-bg-muted', bgSecondary, 'bgSecondary');
  // Compiled CSS emits AA-adjusted text roles (preset textMuted is
  // below 4.5:1 on its own background in most presets); Figma variables
  // must carry the same adjusted values the prototype renders.
  const text = (variable: string, key: string) => {
    const raw = value(key);
    set(variable, parseCssColor(raw) && surfaces.length
      ? accessibleTextColor(raw, surfaces)
      : raw, key);
  };
  text('--atom-text-primary', 'textPrimary');
  text('--atom-text-secondary', 'textSecondary');
  text('--atom-text-muted', 'textMuted');
  set('--atom-border-subtle', value('borderSubtle'), 'borderSubtle');
  set('--atom-border-strong', value('borderStrong'), 'borderStrong');

  const status: Array<[string, string, string]> = [
    ['success', 'statusSuccess', '--atom-text-on-success'],
    ['warning', 'statusWarning', '--atom-text-on-warning'],
    ['danger', 'statusDanger', '--atom-text-on-danger'],
  ];
  for (const [name, key, onVar] of status) {
    const fill = value(key);
    if (!fill) continue;
    set(`--atom-color-${name}`, fill, key);
    if (name === 'danger') set('--atom-color-destructive', fill, key);
    if (parseCssColor(fill)) {
      set(`--atom-color-${name}-hover`, mixHex(fill, '#000000', 0.15), key); // atom-ignore: color-mix endpoint
      // 12% tint: an alpha suffix only works on 6-digit hex (#fff -> the
      // invalid #fff1f); other forms mix over the preset surface.
      set(`--atom-color-${name}-subtle`, /^#[0-9a-f]{6}$/i.test(fill)
        ? `${fill}1f`
        : mixHex(bgPrimary || '#ffffff', fill, 0.12), key); // atom-ignore: tint fallback surface
    }
    onFill(onVar, fill, key);
    accent(`--atom-text-${name}-accent`, fill, key);
  }
  // Presets carry no info color; its accent text still adjusts to the
  // preset surfaces, matching the compiled CSS.
  const semantic = isRecord(theme.semantic) ? theme.semantic : {};
  const infoNode = isRecord(semantic.info) ? semantic.info : {};
  const info = resolveTokenValue(infoNode.$value, root);
  if (typeof info === 'string') {
    accent('--atom-text-info-accent', info, 'info');
    // Compiled CSS emits the info subtle as a 12% tint in preset blocks;
    // without this overlay Figma kept the base blue-50 under the
    // dark-adjusted accent text.
    if (parseCssColor(info)) set('--atom-color-info-subtle', /^#[0-9a-f]{6}$/i.test(info)
      ? `${info}1f`
      : mixHex(bgPrimary || '#ffffff', info, 0.12), 'info'); // atom-ignore: tint fallback surface
  }
  // The preset radius drives --radius (the radius-md alias) in CSS.
  const radius = resolveTokenValue(preset.borderRadius, root);
  if (typeof radius === 'string' && !radius.startsWith('{')) {
    set('--atom-radius-md', radius, 'borderRadius');
  }
  // Same overlay for the preset fontFamily the compiled CSS emits as
  // --atom-font-sans; without it Figma keeps the base sans while the
  // approved prototype renders the preset font.
  const fontFamily = resolveTokenValue(preset.fontFamily, root);
  if (typeof fontFamily === 'string' && fontFamily && !fontFamily.startsWith('{')) {
    set('--atom-font-sans', fontFamily, 'fontFamily');
  }
}

export function exportFigmaVariables(ssot: unknown): FigmaVariablesExport {
  const root = isRecord(ssot) ? ssot : {};
  const tokens: Record<string, DtcgToken> = {};
  let skipped = 0;
  // DTCG group $type inheritance: a leaf under a typed group exports
  // with the group's type instead of being silently skipped.
  const walk = (node: unknown, trail: string[], inheritedType: string | null) => {
    if (!isRecord(node)) return;
    const declaredType = typeof node.$type === 'string'
      ? node.$type
      : ('$type' in node ? null : inheritedType);
    if ('$value' in node) {
      const variable = typeof node.variable === 'string' ? node.variable : null;
      if (!variable || !declaredType) {
        skipped += 1;
      } else if (!(variable in tokens)) {
        tokens[variable] = {
          $value: resolveTokenValue(node.$value, root),
          $type: declaredType,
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
      walk(child, [...trail, key], declaredType);
    }
  };
  walk(root, [], null);
  applyActivePreset(root, tokens);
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
