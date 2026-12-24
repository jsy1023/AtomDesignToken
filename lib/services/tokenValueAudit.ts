// SSOT token value audit: a token's resolved value must match its
// declared $type (and theme preset color roles must resolve to colors).
//
// A typo'd literal used to pass every gate: palette blue.600 = "12px"
// and spacing.4 = "#ff0000" compiled to `--atom-space-4: #ff0000`,
// `check` exited 0 after manifest/instructions regeneration, and the
// Figma variables export emitted a color variable whose value is
// "12px" for the designer to import. Reference auditing (dangling
// aliases) cannot see this — the reference resolves, the value is just
// the wrong kind. Aliases are resolved to their terminal literal before
// judging, so a color role pointing at a spacing token is caught too,
// while an alias to an already-reported invalid leaf is not repeated.

export interface InvalidTokenValue {
  /** Dotted location, e.g. palette.color.blue.600.$value */
  location: string;
  /** Declared/expected token type, e.g. color */
  type: string;
  /** Resolved literal that does not fit the type */
  value: string;
  /** CSS variable the leaf emits, when the leaf declares one */
  variable?: string;
}

const ALIAS_PATTERN = /^\{([^}]+)\}$/;

const NAMED_COLORS = new Set([
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige',
  'bisque', 'black', 'blanchedalmond', 'blue', 'blueviolet', 'brown',
  'burlywood', 'cadetblue', 'chartreuse', 'chocolate', 'coral', 'cornflowerblue',
  'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan', 'darkgoldenrod',
  'darkgray', 'darkgreen', 'darkgrey', 'darkkhaki', 'darkmagenta', 'darkolivegreen',
  'darkorange', 'darkorchid', 'darkred', 'darksalmon', 'darkseagreen', 'darkslateblue',
  'darkslategray', 'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink', 'deepskyblue',
  'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite', 'forestgreen',
  'fuchsia', 'gainsboro', 'ghostwhite', 'gold', 'goldenrod', 'gray',
  'green', 'greenyellow', 'grey', 'honeydew', 'hotpink', 'indianred',
  'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen',
  'lemonchiffon', 'lightblue', 'lightcoral', 'lightcyan', 'lightgoldenrodyellow', 'lightgray',
  'lightgreen', 'lightgrey', 'lightpink', 'lightsalmon', 'lightseagreen', 'lightskyblue',
  'lightslategray', 'lightslategrey', 'lightsteelblue', 'lightyellow', 'lime', 'limegreen',
  'linen', 'magenta', 'maroon', 'mediumaquamarine', 'mediumblue', 'mediumorchid',
  'mediumpurple', 'mediumseagreen', 'mediumslateblue', 'mediumspringgreen', 'mediumturquoise', 'mediumvioletred',
  'midnightblue', 'mintcream', 'mistyrose', 'moccasin', 'navajowhite', 'navy',
  'oldlace', 'olive', 'olivedrab', 'orange', 'orangered', 'orchid',
  'palegoldenrod', 'palegreen', 'paleturquoise', 'palevioletred', 'papayawhip', 'peachpuff',
  'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple',
  'red', 'rosybrown', 'royalblue', 'saddlebrown', 'salmon', 'sandybrown',
  'seagreen', 'seashell', 'sienna', 'silver', 'skyblue', 'slateblue',
  'slategray', 'slategrey', 'snow', 'springgreen', 'steelblue', 'tan',
  'teal', 'thistle', 'tomato', 'turquoise', 'violet', 'wheat',
  'white', 'whitesmoke', 'yellow', 'yellowgreen', 'transparent', 'currentcolor',
]);

function isColor(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(v)) return true;
  if (NAMED_COLORS.has(v)) return true;
  const fn = v.match(/^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var)\((.+)\)$/);
  if (!fn) return false;
  const [, name, args] = fn;
  if (name === 'var') return /^--[a-z0-9-]+(?:\s*,[\s\S]+)?$/.test(args.trim());
  if (name === 'color-mix') return /^in\s+[a-z-]+(?:\s+[a-z]+)?\s*,\s*\S[\s\S]*,\s*\S[\s\S]*$/.test(args.trim());
  if (name === 'light-dark') return /^\S[\s\S]*,\s*\S[\s\S]*$/.test(args.trim());
  if (name === 'color') {
    const parts = args.trim().split(/\s+/);
    return parts.length >= 4 && /^[a-z][a-z0-9-]*$/.test(parts[0])
      && parts.slice(1).every((part) => /^-?\d*\.?\d+%?$/.test(part) || part === 'none' || part === '/');
  }
  // Channel functions: every component must be a number, percentage,
  // angle, `none`, or a var()/calc() reference — `rgb(nope)` is not a
  // color even though it is shaped like one.
  const components = args.replace(/,/g, ' ').split(/\s+/).filter(Boolean);
  if (components.length < 3) return false;
  return components.every((part) =>
    part === '/' || part === 'none'
    || /^-?\d*\.?\d+(?:%|deg|rad|grad|turn)?$/.test(part)
    || /^(?:var|calc)\([\s\S]+\)$/.test(part));
}

function isDimension(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (v === '0') return true;
  if (/^-?\d*\.?\d+(?:px|rem|em|%|ch|ex|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|pt|pc|cm|mm|in|q|lh|rlh)$/.test(v)) return true;
  return /^(?:calc|clamp|min|max|var)\(.+\)$/.test(v);
}

function isDuration(value: string): boolean {
  const v = value.trim().toLowerCase();
  return /^-?\d*\.?\d+(?:ms|s)$/.test(v) || /^(?:calc|var)\(.+\)$/.test(v);
}

function isFontWeight(value: unknown): boolean {
  if (typeof value === 'number') return value >= 1 && value <= 1000;
  if (typeof value !== 'string') return false;
  const v = value.trim().toLowerCase();
  if (['normal', 'bold', 'bolder', 'lighter'].includes(v)) return true;
  if (/^var\(.+\)$/.test(v)) return true;
  return /^\d{1,4}$/.test(v) && Number(v) >= 1 && Number(v) <= 1000;
}

function isCubicBezier(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length === 4 && value.every((n) => typeof n === 'number' && Number.isFinite(n));
  }
  if (typeof value !== 'string') return false;
  const v = value.trim().toLowerCase();
  if (['ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'step-start', 'step-end'].includes(v)) return true;
  if (/^var\(.+\)$/.test(v)) return true;
  const match = v.match(/^cubic-bezier\(([^)]+)\)$/);
  if (!match) return false;
  const parts = match[1].split(',').map((p) => Number(p.trim()));
  return parts.length === 4 && parts.every((n) => Number.isFinite(n));
}

const VALIDATORS: Record<string, (value: unknown) => boolean> = {
  color: (v) => typeof v === 'string' && isColor(v),
  dimension: (v) => typeof v === 'string' && isDimension(v),
  duration: (v) => typeof v === 'string' && isDuration(v),
  fontWeight: isFontWeight,
  cubicBezier: isCubicBezier,
  number: (v) => typeof v === 'number' && Number.isFinite(v)
    || typeof v === 'string' && /^-?\d*\.?\d+$/.test(v.trim()),
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function findInvalidTokenValues(ssot: unknown): InvalidTokenValue[] {
  if (!isRecord(ssot)) return [];
  const byPath = new Map<string, unknown>();
  const variableByPath = new Map<string, string>();
  const index = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node) {
      byPath.set(trail.join('.'), node.$value);
      if (typeof node.variable === 'string') variableByPath.set(trail.join('.'), node.variable);
    }
    for (const [key, child] of Object.entries(node)) index(child, [...trail, key]);
  };
  index(ssot, []);

  // Resolve an alias chain to its terminal literal; null when dangling
  // or cyclic (the reference audit reports those, not this one).
  const resolve = (value: unknown): { terminal: unknown; terminalPath: string | null } | null => {
    // Preset color roles arrive as bare strings or { $value } leaves.
    let current = isRecord(value) && '$value' in value ? value.$value : value;
    let terminalPath: string | null = null;
    const seen = new Set<string>();
    for (;;) {
      const match = typeof current === 'string' ? current.trim().match(ALIAS_PATTERN) : null;
      if (!match) return { terminal: current, terminalPath };
      const ref = match[1].trim();
      if (seen.has(ref) || !byPath.has(ref)) return null;
      seen.add(ref);
      terminalPath = ref;
      current = byPath.get(ref);
    }
  };

  const issues: InvalidTokenValue[] = [];
  const reportedLeaves = new Set<string>();
  // Literal leaves are judged before aliases regardless of document key
  // order, so alias dedupe below sees every reported root cause.
  const queue: Array<{ location: string; type: string; raw: unknown; ownLeaf: boolean }> = [];
  const judge = (location: string, type: string, raw: unknown, ownLeaf: boolean): void => {
    queue.push({ location, type, raw, ownLeaf });
  };
  const processQueue = (): void => {
    const isAliasRaw = (raw: unknown): boolean => {
      const v = isRecord(raw) && '$value' in raw ? raw.$value : raw;
      return typeof v === 'string' && ALIAS_PATTERN.test(v.trim());
    };
    queue.sort((a, b) => Number(isAliasRaw(a.raw)) - Number(isAliasRaw(b.raw)));
    for (const { location, type, raw, ownLeaf } of queue) {
    const validator = VALIDATORS[type];
    if (!validator) continue;
    const resolved = resolve(raw);
    if (!resolved) continue;
    if (validator(resolved.terminal)) continue;
    // An alias to a leaf already reported for its own type is the same
    // root cause; naming every referencing role would flood the report.
    const rawValue = isRecord(raw) && '$value' in raw ? raw.$value : raw;
    const isAlias = typeof rawValue === 'string' && ALIAS_PATTERN.test(rawValue.trim());
    if (isAlias && resolved.terminalPath && reportedLeaves.has(resolved.terminalPath)) continue;
    if (ownLeaf && !isAlias) reportedLeaves.add(location.replace(/\.\$value$/, ''));
    const variable = variableByPath.get(location.replace(/\.\$value$/, ''))
      ?? (resolved.terminalPath ? variableByPath.get(resolved.terminalPath) : undefined);
    issues.push({
      location,
      type,
      ...(variable ? { variable } : {}),
      value: typeof resolved.terminal === 'string' ? resolved.terminal : JSON.stringify(resolved.terminal),
    });
    }
  };

  // Typed leaves anywhere in the document (palette, semantic, ...).
  // Composite values (typography/shadow objects) have no validator and
  // are skipped; their alias fields are reference-audited separately.
  const walk = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node && typeof node.$type === 'string') {
      judge([...trail, '$value'].join('.'), node.$type, node.$value, true);
    }
    for (const [key, child] of Object.entries(node)) walk(child, [...trail, key]);
  };
  walk(ssot, []);

  // Theme presets carry untyped color roles plus brandColor/borderRadius;
  // a typo there only surfaces when the designer switches to that theme.
  const presets = isRecord(ssot.theme) && isRecord(ssot.theme.presets) ? ssot.theme.presets : {};
  for (const [presetId, preset] of Object.entries(presets)) {
    if (!isRecord(preset)) continue;
    if ('brandColor' in preset) {
      judge(`theme.presets.${presetId}.brandColor`, 'color', preset.brandColor, false);
    }
    if ('borderRadius' in preset) {
      judge(`theme.presets.${presetId}.borderRadius`, 'dimension', preset.borderRadius, false);
    }
    if (isRecord(preset.tokens)) {
      for (const [role, value] of Object.entries(preset.tokens)) {
        judge(`theme.presets.${presetId}.tokens.${role}`, 'color', value, false);
      }
    }
  }
  processQueue();
  return issues;
}

export function formatInvalidTokenValueLines(issues: InvalidTokenValue[]): string[] {
  return issues.map((issue) =>
    `${issue.location}${issue.variable ? ` (${issue.variable})` : ''}: ${issue.type} 토큰 값으로 쓸 수 없는 ${JSON.stringify(issue.value)}`);
}
