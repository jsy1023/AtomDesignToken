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
//
// The $type declaration itself is audited too: deleting it (or typing
// "colour") used to bypass validation entirely — compile/check stayed
// green, the Figma export silently skipped the variable leaf or
// exported the unknown $type verbatim. DTCG group $type inheritance
// is honoured, so a leaf under a typed group is judged (and exported)
// with the group's type. Untyped leaves without a CSS variable
// (preset roles, component internals) stay legal: they are judged by
// role/reference, not by $type.

import { CSS_NAMED_COLOR_NAMES } from './tokenContrast';

export interface InvalidTokenValue {
  /** Dotted location, e.g. palette.color.blue.600.$value */
  location: string;
  /** Declared/expected token type, e.g. color */
  type: string;
  /** Resolved literal that does not fit the type */
  value: string;
  /** CSS variable the leaf emits, when the leaf declares one */
  variable?: string;
  /** Set when the declaration itself is the problem, not the value */
  reason?: 'unknown-type' | 'missing-type' | 'unknown-preset-role'
    | 'invalid-preset-mode' | 'preset-id-mismatch'
    | 'property-category-mismatch';
  /** Property category, for property-category-mismatch */
  category?: string;
  /** $type of the token actually pointed at, for the same */
  actualType?: string;
}

/** Property category (componentScaffold/studioRegistryServer
 * VALID_PROPERTY_CATEGORIES) -> the $type its token must carry. */
const PROPERTY_CATEGORY_TOKEN_TYPES: Record<string, string> = {
  color: 'color',
  radius: 'dimension',
  spacing: 'dimension',
  size: 'dimension',
  typography: 'typography',
};

export interface PropertyCategoryMismatch {
  category: string;
  /** $type the category requires */
  expectedType: string;
  /** $type(s) the pointed-at token actually declares */
  actualType: string;
}

/** CSS variable -> declared $type(s) of the leaves emitting it, with
 * DTCG group $type inheritance. */
function collectVariableTokenTypes(ssot: unknown): Map<string, Set<string>> {
  const types = new Map<string, Set<string>>();
  const walk = (node: unknown, inherited: unknown): void => {
    if (!isRecord(node)) return;
    const declared = '$type' in node ? node.$type : inherited;
    if ('$value' in node && typeof node.variable === 'string'
      && typeof declared === 'string') {
      const variable = node.variable.trim();
      if (!types.has(variable)) types.set(variable, new Set());
      types.get(variable)!.add(declared);
    }
    for (const child of Object.values(node)) walk(child, declared);
  };
  walk(ssot, undefined);
  return types;
}

function mismatchFor(
  variableTypes: Map<string, Set<string>>,
  category: unknown,
  variable: unknown,
): PropertyCategoryMismatch | null {
  if (typeof category !== 'string' || typeof variable !== 'string') return null;
  const expectedType = PROPERTY_CATEGORY_TOKEN_TYPES[category];
  if (!expectedType) return null;
  const actual = variableTypes.get(variable.trim());
  // Generated/external/unresolved variables declare no typed leaf;
  // existence is the reference audit's report, kind is unknowable.
  if (!actual || actual.has(expectedType)) return null;
  return { category, expectedType, actualType: [...actual].sort().join('/') };
}

/**
 * One property/binding reference judged against an SSOT, for callers
 * outside the document audit (component submit, whose spec properties
 * are not in the SSOT yet).
 */
export function findPropertyCategoryMismatch(
  ssot: unknown,
  category: unknown,
  variable: unknown,
): PropertyCategoryMismatch | null {
  return mismatchFor(collectVariableTokenTypes(ssot), category, variable);
}

const ALIAS_PATTERN = /^\{([^}]+)\}$/;

const NAMED_COLORS = new Set([...CSS_NAMED_COLOR_NAMES, 'transparent', 'currentcolor',
  // CSS system colors are valid <color> values too.
  'accentcolor', 'accentcolortext', 'activebutton', 'activetext', 'buttonborder',
  'buttonface', 'buttontext', 'canvas', 'canvastext', 'field', 'fieldtext',
  'graytext', 'highlight', 'highlighttext', 'linktext', 'mark', 'marktext',
  'selecteditem', 'selecteditemtext', 'visitedtext']);

/** If `value` is exactly one function call, its [name, inner args]. */
function fnCall(value: string): [string, string] | null {
  const match = value.trim().match(/^([a-zA-Z-]+)\(([\s\S]*)\)$/);
  if (!match) return null;
  let depth = 0;
  for (let i = match[1].length; i < value.trim().length; i++) {
    const ch = value.trim()[i];
    if (ch === '(') depth++;
    else if (ch === ')' && --depth === 0 && i !== value.trim().length - 1) return null;
  }
  return depth === 0 ? [match[1].toLowerCase(), match[2]] : null;
}

/** Parse var(--name[, fallback]); the fallback is everything after the
 * first top-level comma, so font stacks keep their own commas. */
function parseVar(value: string): { fallback?: string } | null {
  const call = fnCall(value);
  if (!call || call[0] !== 'var') return null;
  const parts = splitTopLevel(call[1]);
  if (!/^--[a-zA-Z0-9_-]+$/.test(parts[0].trim())) return null;
  if (parts.length === 1) return {};
  const fallback = parts.slice(1).join(',').trim();
  return fallback ? { fallback } : null;
}

// CSS math (calc/min/max/clamp/var/env/...) judged by argument and
// result type, not shape: calc(banana), calc(1s + 2px) and clamp(1px)
// used to pass every gate and the browser dropped the declaration
// wherever the token was used. 'unknown' is a var()/env() whose type
// only the consumer project knows; its fallback is still judged.
type MathType = 'number' | 'length' | 'percentage' | 'length-percentage'
  | 'time' | 'angle' | 'unknown' | null;

const UNIT_TYPES: Record<string, MathType> = {};
for (const unit of ['px', 'rem', 'em', 'ch', 'ex', 'cap', 'ic', 'lh', 'rlh', 'vw', 'vh',
  'vmin', 'vmax', 'svw', 'svh', 'lvw', 'lvh', 'dvw', 'dvh', 'cqw', 'cqh', 'cqi', 'cqb',
  'cqmin', 'cqmax', 'pt', 'pc', 'cm', 'mm', 'in', 'q']) UNIT_TYPES[unit] = 'length';
UNIT_TYPES['%'] = 'percentage';
UNIT_TYPES.ms = 'time'; UNIT_TYPES.s = 'time';
for (const unit of ['deg', 'rad', 'grad', 'turn']) UNIT_TYPES[unit] = 'angle';

function mathType(value: string): MathType {
  let pos = 0;
  const src = value;
  const skip = (): boolean => {
    const start = pos;
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    return pos > start;
  };
  const merge = (a: MathType, b: MathType): MathType => {
    if (!a || !b) return null;
    if (a === 'unknown' || b === 'unknown') return 'unknown';
    if (a === b) return a;
    const pair = [a, b].sort().join('+');
    return pair === 'length+percentage' || pair.includes('length-percentage')
      && !pair.includes('number') && !pair.includes('time') && !pair.includes('angle')
      ? 'length-percentage' : null;
  };
  const argsOf = (inner: string): MathType[] | null => {
    const types = splitTopLevel(inner).map((arg) => mathType(arg));
    return types.every(Boolean) ? types as MathType[] : null;
  };
  function factor(): MathType {
    skip();
    if (src[pos] === '(') {
      pos++;
      const inner = expr();
      skip();
      if (src[pos] !== ')') return null;
      pos++;
      return inner;
    }
    if (src[pos] === '-' || src[pos] === '+') {
      pos++;
      return factor();
    }
    const num = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?([a-z%]+)?/iy;
    num.lastIndex = pos;
    const numMatch = num.exec(src);
    if (numMatch && numMatch[0]) {
      pos = num.lastIndex;
      return numMatch[1] ? UNIT_TYPES[numMatch[1].toLowerCase()] ?? null : 'number';
    }
    const ident = /[a-zA-Z][a-zA-Z0-9-]*/y;
    ident.lastIndex = pos;
    const identMatch = ident.exec(src);
    if (!identMatch) return null;
    const name = identMatch[0].toLowerCase();
    pos = ident.lastIndex;
    if (src[pos] !== '(') return ['pi', 'e', 'infinity', 'nan'].includes(name) ? 'number' : null;
    // Capture the balanced argument list, then judge it as a whole.
    let depth = 0;
    const start = pos;
    for (; pos < src.length; pos++) {
      if (src[pos] === '(') depth++;
      else if (src[pos] === ')' && --depth === 0) break;
    }
    if (depth !== 0) return null;
    const inner = src.slice(start + 1, pos);
    pos++;
    if (name === 'var' || name === 'env') {
      // The fallback is what renders when the variable is unset, so it
      // carries the type: var(--x, 12px) cannot be a duration. Without
      // a fallback the type is the consumer's to know ('unknown'); a
      // bare 0 fallback fits length and number contexts alike.
      let fallback: string | undefined;
      if (name === 'var') {
        const parsed = parseVar(`var(${inner})`);
        if (!parsed) return null;
        fallback = parsed.fallback;
      } else {
        const parts = splitTopLevel(inner);
        if (!/^[a-zA-Z][a-zA-Z0-9-]*$/.test(parts[0].trim())) return null;
        fallback = parts.slice(1).join(',').trim() || undefined;
      }
      if (fallback === undefined) return 'unknown';
      return fallback === '0' ? 'unknown' : mathType(fallback);
    }
    if (name === 'calc') return mathType(inner);
    if (name === 'round') {
      const parts = splitTopLevel(inner);
      const strategy = ['nearest', 'up', 'down', 'to-zero'].includes(parts[0].trim().toLowerCase());
      const types = argsOf(parts.slice(strategy ? 1 : 0).join(','));
      return types && types.length >= 1 && types.length <= 2
        ? types.reduce(merge) : null;
    }
    const types = argsOf(inner);
    if (!types) return null;
    const merged = types.reduce(merge);
    switch (name) {
      case 'min': case 'max': case 'hypot': return merged;
      case 'clamp': return types.length === 3 ? merged : null;
      case 'mod': case 'rem': return types.length === 2 ? merged : null;
      case 'abs': return types.length === 1 ? types[0] : null;
      case 'sign': return types.length === 1 ? 'number' : null;
      case 'sin': case 'cos': case 'tan':
        return types.length === 1 && ['angle', 'number', 'unknown'].includes(types[0]!) ? 'number' : null;
      case 'asin': case 'acos': case 'atan':
        return types.length === 1 && ['number', 'unknown'].includes(types[0]!) ? 'angle' : null;
      case 'atan2': return types.length === 2 ? 'angle' : null;
      case 'pow': return types.length === 2 && types.every((t) => t === 'number' || t === 'unknown') ? 'number' : null;
      case 'sqrt': case 'exp':
        return types.length === 1 && (types[0] === 'number' || types[0] === 'unknown') ? 'number' : null;
      case 'log':
        return types.length >= 1 && types.length <= 2
          && types.every((t) => t === 'number' || t === 'unknown') ? 'number' : null;
      default: return null;
    }
  }
  function term(): MathType {
    let left = factor();
    for (;;) {
      const save = pos;
      skip();
      const op = src[pos];
      if (op !== '*' && op !== '/') { pos = save; return left; }
      pos++;
      const right = factor();
      if (!left || !right) return null;
      if (op === '*') {
        left = left === 'number' ? right : right === 'number' ? left
          : left === 'unknown' || right === 'unknown' ? 'unknown' : null;
      } else {
        left = right === 'number' ? left
          : right === 'unknown' || left === 'unknown' ? 'unknown'
          : left === right ? 'number' : null;
      }
      if (!left) return null;
    }
  }
  function expr(): MathType {
    let left = term();
    for (;;) {
      const save = pos;
      const spaceBefore = skip();
      const op = src[pos];
      if (op !== '+' && op !== '-') { pos = save; return left; }
      // CSS requires whitespace around binary + and -; calc(1rem+2px)
      // and calc(1rem +2px) are dropped by the browser.
      const spaceAfter = /\s/.test(src[pos + 1] ?? '');
      if (!spaceBefore || !spaceAfter) return null;
      pos++;
      const right = term();
      left = merge(left, right);
      if (!left) return null;
    }
  }
  const result = expr();
  skip();
  return pos === src.length ? result : null;
}

function isMathOfType(value: string, types: MathType[]): boolean {
  if (!fnCall(value)) return false;
  const type = mathType(value.trim());
  return type !== null && types.includes(type);
}

const COLOR_CHANNEL = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:%|deg|rad|grad|turn)?$/i;
function isColorChannel(part: string): boolean {
  const p = part.trim().toLowerCase();
  return p === 'none' || COLOR_CHANNEL.test(p)
    || isMathOfType(p, ['number', 'percentage', 'angle', 'unknown']);
}

/** 3 channels plus an optional `/ alpha`, in space-separated form. */
function isChannelList(words: string[]): boolean {
  if (words.length === 3) return words.every(isColorChannel);
  return words.length === 5 && words[3] === '/'
    && words.slice(0, 3).every(isColorChannel) && isColorChannel(words[4]);
}

const RELATIVE_CHANNELS: Record<string, string[]> = {
  rgb: ['r', 'g', 'b'], rgba: ['r', 'g', 'b'], hsl: ['h', 's', 'l'], hsla: ['h', 's', 'l'],
  hwb: ['h', 'w', 'b'], lab: ['l', 'a', 'b'], lch: ['l', 'c', 'h'],
  oklab: ['l', 'a', 'b'], oklch: ['l', 'a', 'b', 'c', 'h'],
};

function isColor(value: string): boolean {
  const v = value.trim();
  const lower = v.toLowerCase();
  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return true;
  if (NAMED_COLORS.has(lower)) return true;
  const call = fnCall(v);
  if (!call) return false;
  const [name, args] = call;
  if (name === 'var') {
    const parsed = parseVar(v);
    return !!parsed && (parsed.fallback === undefined || isColor(parsed.fallback));
  }
  if (name === 'light-dark') {
    const parts = splitTopLevel(args);
    return parts.length === 2 && parts.every((part) => isColor(part.trim()));
  }
  if (name === 'color-mix') {
    const parts = splitTopLevel(args);
    if (parts.length !== 3) return false;
    const space = parts[0].trim().toLowerCase().match(
      /^in\s+(srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|lab|oklab|hsl|hwb|lch|oklch|xyz|xyz-d50|xyz-d65)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?$/);
    if (!space) return false;
    return parts.slice(1).every((part) => {
      const trimmed = part.trim();
      // A trailing percentage weights the color; the rest must be one.
      const weighted = trimmed.match(/^([\s\S]+?)\s+[+-]?(?:\d+\.?\d*|\.\d+)%$/);
      return isColor(weighted ? weighted[1] : trimmed);
    });
  }
  if (name === 'color') {
    const words = splitWords(args);
    return ['srgb', 'srgb-linear', 'display-p3', 'a98-rgb', 'prophoto-rgb',
      'rec2020', 'xyz', 'xyz-d50', 'xyz-d65'].includes(words[0]?.toLowerCase() ?? '')
      && isChannelList(words.slice(1));
  }
  if (!(name in RELATIVE_CHANNELS)) return false;
  // Legacy comma form exists only for rgb/hsl (rgba/hsla carry alpha).
  if (args.includes(',')) {
    if (!['rgb', 'rgba', 'hsl', 'hsla'].includes(name)) return false;
    const parts = splitTopLevel(args);
    const expected = name.endsWith('a') ? 4 : 3;
    return (parts.length === expected || parts.length === 3)
      && parts.every((part) => isColorChannel(part));
  }
  const words = splitWords(args);
  if (words[0]?.toLowerCase() === 'from') {
    // Relative color: rgb(from <color> r g b [/ alpha]).
    if (words.length < 5 || !isColor(words[1])) return false;
    const channels = words.slice(2);
    const keywords = new Set([...RELATIVE_CHANNELS[name], 'alpha']);
    const channel = (part: string): boolean =>
      keywords.has(part.toLowerCase()) || isColorChannel(part);
    if (channels.length === 3) return channels.every(channel);
    return channels.length === 5 && channels[3] === '/'
      && channels.slice(0, 3).every(channel) && channel(channels[4]);
  }
  return isChannelList(words);
}

function isDimension(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (v === '0') return true;
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|ch|ex|cap|ic|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|cqw|cqh|cqi|cqb|cqmin|cqmax|pt|pc|cm|mm|in|q|lh|rlh)$/.test(v)) return true;
  return isMathOfType(v, ['length', 'percentage', 'length-percentage', 'unknown']);
}

function isDuration(value: string): boolean {
  const v = value.trim().toLowerCase();
  // A negative duration is dropped by the browser; the transition
  // silently loses its timing.
  if (/^\+?(?:\d+\.?\d*|\.\d+)(?:ms|s)$/.test(v)) return true;
  return isMathOfType(v, ['time', 'unknown']);
}

function isFontWeight(value: unknown): boolean {
  if (typeof value === 'number') return value >= 1 && value <= 1000;
  if (typeof value !== 'string') return false;
  const v = value.trim().toLowerCase();
  if (['normal', 'bold', 'bolder', 'lighter'].includes(v)) return true;
  const parsed = parseVar(v);
  if (parsed) return parsed.fallback === undefined || isFontWeight(parsed.fallback);
  if (isMathOfType(v, ['number', 'unknown'])) return true;
  return /^\d{1,4}$/.test(v) && Number(v) >= 1 && Number(v) <= 1000;
}

function isCubicBezier(value: unknown): boolean {
  // CSS requires the x coordinates in [0, 1] (y may overshoot for
  // bounce); cubic-bezier(2, 0, -1, 1) is dropped by the browser, so
  // the transition silently loses its easing.
  const inRange = (parts: number[]): boolean =>
    parts.length === 4 && parts.every((n) => Number.isFinite(n))
    && parts[0] >= 0 && parts[0] <= 1 && parts[2] >= 0 && parts[2] <= 1;
  if (Array.isArray(value)) {
    return value.every((n) => typeof n === 'number') && inRange(value as number[]);
  }
  if (typeof value !== 'string') return false;
  const v = value.trim().toLowerCase();
  if (['ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'step-start', 'step-end'].includes(v)) return true;
  const parsed = parseVar(v);
  if (parsed) return parsed.fallback === undefined || isCubicBezier(parsed.fallback);
  const call = fnCall(v);
  if (!call) return false;
  if (call[0] === 'cubic-bezier') {
    return inRange(call[1].split(',').map((p) => Number(p.trim())));
  }
  if (call[0] === 'steps') {
    const parts = call[1].split(',').map((p) => p.trim());
    const count = Number(parts[0]);
    if (!Number.isInteger(count) || count < 1 || parts.length > 2) return false;
    if (parts.length === 1) return true;
    if (!['jump-start', 'jump-end', 'jump-none', 'jump-both', 'start', 'end'].includes(parts[1])) return false;
    return parts[1] !== 'jump-none' || count >= 2;
  }
  if (call[0] === 'linear') {
    const stops = splitTopLevel(call[1]);
    return stops.length >= 2 && stops.every((stop) => {
      const words = stop.trim().split(/\s+/);
      return words.length >= 1 && words.length <= 3
        && (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(words[0]) || isMathOfType(words[0], ['number', 'unknown']))
        && words.slice(1).every((word) => /^[+-]?(?:\d+\.?\d*|\.\d+)%$/.test(word));
    });
  }
  return false;
}

/** Split on commas that are not inside parentheses or quotes. */
function splitTopLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let current = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0 && !quote) {
      parts.push(current);
      current = '';
    } else current += ch;
  }
  parts.push(current);
  return parts;
}

/** Split on whitespace that is not inside parentheses. */
function splitWords(value: string): string[] {
  const words: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (current) words.push(current);
      current = '';
    } else current += ch;
  }
  if (current) words.push(current);
  return words;
}

function isShadow(value: unknown): boolean {
  // DTCG composite form: one object or an array of them.
  if (Array.isArray(value)) return value.length > 0 && value.every(isShadow);
  if (isRecord(value)) {
    const length = (v: unknown): boolean =>
      typeof v === 'string' && (isDimension(v) || /^\{[^}]+\}$/.test(v.trim()));
    return length(value.offsetX) && length(value.offsetY)
      && (value.blur === undefined || length(value.blur))
      && (value.spread === undefined || length(value.spread))
      && (value.color === undefined
        || (typeof value.color === 'string' && (isColor(value.color) || /^\{[^}]+\}$/.test(value.color.trim()))))
      && (value.inset === undefined || typeof value.inset === 'boolean');
  }
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (v.toLowerCase() === 'none') return true;
  const parsed = parseVar(v);
  if (parsed) return parsed.fallback === undefined || isShadow(parsed.fallback);
  // Each layer: optional `inset`, 2-4 lengths, optional color, in any
  // order the grammar allows. Anything else ("banana") is dropped by
  // the browser, so the surface silently loses its shadow.
  return splitTopLevel(v).every((layer) => {
    const layerVar = parseVar(layer.trim());
    if (layerVar) return layerVar.fallback === undefined || isShadow(layerVar.fallback);
    const words = splitWords(layer);
    if (words.length === 0) return false;
    let lengths = 0;
    let colors = 0;
    let insets = 0;
    for (const word of words) {
      const w = word.toLowerCase();
      if (w === 'inset') insets++;
      else if (isDimension(word)) lengths++;
      else if (isColor(word)) colors++;
      else return false;
    }
    return lengths >= 2 && lengths <= 4 && colors <= 1 && insets <= 1;
  });
}

function isFontFamily(value: unknown): boolean {
  // DTCG allows a single family or an array of families.
  if (Array.isArray(value)) return value.length > 0 && value.every(isFontFamily);
  if (typeof value !== 'string') return false;
  const v = value.trim();
  const parsed = parseVar(v);
  if (parsed) return parsed.fallback === undefined || isFontFamily(parsed.fallback);
  // A family is a quoted name or a sequence of identifiers; a bare
  // length/number/color ("12px") is dropped by the browser and the
  // whole stack silently falls back.
  return splitTopLevel(v).every((family) => {
    const f = family.trim();
    if (!f) return false;
    const familyVar = parseVar(f);
    if (familyVar) return familyVar.fallback === undefined || isFontFamily(familyVar.fallback);
    if (/^'[^']+'$/.test(f) || /^"[^"]+"$/.test(f)) return true;
    return f.split(/\s+/).every((ident) => /^-?[\p{L}_][\p{L}\p{N}_-]*$/u.test(ident));
  });
}

/** "28px (1.75rem)" / "800 (ExtraBold)": the compiler keeps the leading
 * token and drops the parenthesized human label, so judge that token. */
function stripLabel(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const match = value.trim().match(/^([^\s(]+)\s+\([^)]*\)$/);
  return match ? match[1] : value;
}

function isLineHeight(value: unknown): boolean {
  const v = stripLabel(value);
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0;
  if (typeof v !== 'string') return false;
  const t = v.trim().toLowerCase();
  return t === 'normal' || /^\d*\.?\d+$/.test(t) || isDimension(t);
}

function isTypography(
  value: unknown,
  resolveField: (field: unknown) => unknown,
): boolean {
  if (!isRecord(value)) return false;
  // fontSize is required: without it the compiler emits no variable at
  // all and `font: var(--atom-font-*)` silently resolves to nothing.
  const field = (
    name: string,
    judge: (v: unknown) => boolean,
    required = false,
  ): boolean => {
    if (value[name] === undefined) return !required;
    const terminal = resolveField(value[name]);
    // Dangling/cyclic aliases are the reference audit's report.
    if (terminal === undefined) return true;
    return judge(stripLabel(terminal));
  };
  const fontSizeKeywords = ['xx-small', 'x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'smaller', 'larger'];
  return field('fontSize', (v) => typeof v === 'string'
    && (isDimension(v) || fontSizeKeywords.includes(v.trim().toLowerCase())), true)
    && field('lineHeight', isLineHeight)
    && field('fontWeight', isFontWeight)
    && field('fontFamily', isFontFamily)
    && field('letterSpacing', (v) => typeof v === 'string'
      && (v.trim().toLowerCase() === 'normal' || isDimension(v)));
}

const VALIDATORS: Record<string, (value: unknown) => boolean> = {
  color: (v) => typeof v === 'string' && isColor(v),
  dimension: (v) => typeof v === 'string' && isDimension(v),
  duration: (v) => typeof v === 'string' && isDuration(v),
  fontWeight: isFontWeight,
  cubicBezier: isCubicBezier,
  shadow: isShadow,
  fontFamily: isFontFamily,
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
    // Typography composite fields may themselves be aliases; resolve
    // each to its terminal literal so fontSize -> {color} is caught.
    const validators: Record<string, (value: unknown) => boolean> = {
      ...VALIDATORS,
      typography: (v) => isTypography(v, (f) => resolve(f)?.terminal),
    };
    for (const { location, type, raw, ownLeaf } of queue) {
    const validator = validators[type];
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

  // Typed leaves anywhere in the document (palette, semantic, ...),
  // with DTCG group $type inheritance. An unknown declared type is
  // reported once at its declaration site (a typo'd group type is one
  // root cause, not one per leaf under it); a variable-carrying leaf
  // with no effective type is reported as missing, since the Figma
  // export would silently skip it.
//
// Component property categories are audited against the $type of the
// token their default (and the matching variable binding) points at:
// split/grid/stack declared gap as `spacing` but defaulted to
// --atom-palette-gray-200, so the compiler emitted
// `--atom-split-default-gap: var(--atom-palette-gray-200)` and the
// browser silently dropped the gap declaration. The reference
// resolved and the leaf value was a valid color, so neither audit
// could see it. Generated/external variables (no typed leaf declares
// them) are skipped — their kind is not ours to judge.
  const knownTypes = new Set([...Object.keys(VALIDATORS), 'typography']);
  const reportedTypeSites = new Set<string>();
  const walk = (
    node: unknown,
    trail: string[],
    inherited: { type: unknown; source: string[] } | null,
  ): void => {
    if (!isRecord(node)) return;
    const declared = '$type' in node ? { type: node.$type, source: trail } : inherited;
    if ('$value' in node) {
      if (declared && (typeof declared.type !== 'string' || !knownTypes.has(declared.type))) {
        const site = [...declared.source, '$type'].join('.');
        if (!reportedTypeSites.has(site)) {
          reportedTypeSites.add(site);
          const variable = typeof node.variable === 'string' ? node.variable : undefined;
          issues.push({
            location: site,
            type: typeof declared.type === 'string' ? declared.type : JSON.stringify(declared.type),
            value: typeof declared.type === 'string' ? declared.type : JSON.stringify(declared.type),
            ...(variable ? { variable } : {}),
            reason: 'unknown-type',
          });
        }
      } else if (declared) {
        judge([...trail, '$value'].join('.'), declared.type as string, node.$value, true);
      } else if (typeof node.variable === 'string') {
        issues.push({
          location: [...trail, '$type'].join('.'),
          type: '',
          value: '',
          variable: node.variable,
          reason: 'missing-type',
        });
      }
    }
    for (const [key, child] of Object.entries(node)) walk(child, [...trail, key], declared);
  };
  walk(ssot, [], null);

  // Theme presets carry untyped color roles plus brandColor/borderRadius;
  // a typo there only surfaces when the designer switches to that theme.
  // The preset shape is audited too: the compiler reads a fixed role set
  // and emits `color-scheme: <mode>` verbatim, and the studio hydrates a
  // preset by its `id` field while the compiler keys the CSS block by
  // the presets map key — so a typo'd role (textPrimery), mode (drak),
  // or id field each compiled and checked clean while that part of the
  // theme silently never applied.
  const PRESET_ROLES = new Set([
    'primary', 'primaryHover', 'primaryLight',
    'secondary', 'secondaryHover', 'secondaryLight',
    'bgPrimary', 'bgSecondary',
    'textPrimary', 'textSecondary', 'textMuted',
    'borderSubtle', 'borderStrong',
    'statusSuccess', 'statusDanger', 'statusWarning',
  ]);
  const presets = isRecord(ssot.theme) && isRecord(ssot.theme.presets) ? ssot.theme.presets : {};
  for (const [presetId, preset] of Object.entries(presets)) {
    if (!isRecord(preset)) continue;
    if ('id' in preset && preset.id !== presetId) {
      issues.push({
        location: `theme.presets.${presetId}.id`,
        type: 'preset-id',
        value: typeof preset.id === 'string' ? preset.id : JSON.stringify(preset.id),
        reason: 'preset-id-mismatch',
      });
    }
    if ('mode' in preset && preset.mode !== 'light' && preset.mode !== 'dark') {
      issues.push({
        location: `theme.presets.${presetId}.mode`,
        type: 'preset-mode',
        value: typeof preset.mode === 'string' ? preset.mode : JSON.stringify(preset.mode),
        reason: 'invalid-preset-mode',
      });
    }
    if ('brandColor' in preset) {
      judge(`theme.presets.${presetId}.brandColor`, 'color', preset.brandColor, false);
    }
    if ('borderRadius' in preset) {
      judge(`theme.presets.${presetId}.borderRadius`, 'dimension', preset.borderRadius, false);
    }
    if ('fontFamily' in preset && preset.fontFamily !== undefined) {
      judge(`theme.presets.${presetId}.fontFamily`, 'fontFamily', preset.fontFamily, false);
    }
    if (isRecord(preset.tokens)) {
      for (const [role, value] of Object.entries(preset.tokens)) {
        if (!PRESET_ROLES.has(role)) {
          issues.push({
            location: `theme.presets.${presetId}.tokens.${role}`,
            type: 'preset-role',
            value: role,
            reason: 'unknown-preset-role',
          });
          continue;
        }
        judge(`theme.presets.${presetId}.tokens.${role}`, 'color', value, false);
      }
    }
  }
  // Component properties: the category promises a token kind (the
  // studio picker filters by it, the CSS property it feeds expects
  // it), so a default/binding pointing at another kind compiles to a
  // declaration the browser drops. Bindings are judged by the
  // property with the same key — that is the variable the compiler
  // actually emits (--atom-<component>-<variable>-<key>).
  if (isRecord(ssot.components)) {
    const variableTypes = collectVariableTokenTypes(ssot);
    const report = (location: string, variable: string, m: PropertyCategoryMismatch): void => {
      issues.push({
        location,
        type: m.expectedType,
        value: variable,
        variable,
        reason: 'property-category-mismatch',
        category: m.category,
        actualType: m.actualType,
      });
    };
    for (const [componentId, component] of Object.entries(ssot.components)) {
      if (!isRecord(component)) continue;
      const categoryByKey = new Map<string, unknown>();
      if (Array.isArray(component.properties)) {
        component.properties.forEach((property, idx) => {
          if (!isRecord(property)) return;
          if (typeof property.key === 'string') categoryByKey.set(property.key, property.category);
          const m = mismatchFor(variableTypes, property.category, property.defaultPaletteId);
          if (m) {
            report(
              `components.${componentId}.properties.${idx}.defaultPaletteId`,
              String(property.defaultPaletteId).trim(),
              m,
            );
          }
        });
      }
      if (isRecord(component.variables)) {
        for (const [variableId, variable] of Object.entries(component.variables)) {
          if (!isRecord(variable) || !isRecord(variable.tokens)) continue;
          for (const [key, token] of Object.entries(variable.tokens)) {
            if (!isRecord(token)) continue;
            const m = mismatchFor(variableTypes, categoryByKey.get(key), token.targetVariable);
            if (m) {
              report(
                `components.${componentId}.variables.${variableId}.tokens.${key}.targetVariable`,
                String(token.targetVariable).trim(),
                m,
              );
            }
          }
        }
      }
    }
  }
  processQueue();
  return issues;
}

export function formatInvalidTokenValueLines(issues: InvalidTokenValue[]): string[] {
  const known = [...Object.keys(VALIDATORS), 'typography'].join('/');
  return issues.map((issue) => {
    const head = `${issue.location}${issue.variable ? ` (${issue.variable})` : ''}`;
    if (issue.reason === 'unknown-type') {
      return `${head}: 알 수 없는 $type ${JSON.stringify(issue.value)} — ${known} 중 하나여야 합니다 (오타면 값 검증이 우회되고 Figma로 그대로 나갑니다)`;
    }
    if (issue.reason === 'missing-type') {
      return `${head}: $type이 없습니다 — 값이 검증되지 않고 Figma variables에서 조용히 빠집니다`;
    }
    if (issue.reason === 'unknown-preset-role') {
      return `${head}: 알 수 없는 테마 역할 ${JSON.stringify(issue.value)} — 컴파일러가 읽지 않아 테마 전환 시 조용히 빠집니다`;
    }
    if (issue.reason === 'invalid-preset-mode') {
      return `${head}: mode는 "light" 또는 "dark"여야 합니다 (지금 ${JSON.stringify(issue.value)} — color-scheme으로 그대로 나가 브라우저가 버립니다)`;
    }
    if (issue.reason === 'preset-id-mismatch') {
      return `${head}: id ${JSON.stringify(issue.value)}가 presets 키와 다릅니다 — 스튜디오는 id로, CSS 블록은 키로 찾아 테마가 조용히 적용되지 않습니다`;
    }
    if (issue.reason === 'property-category-mismatch') {
      return `${head}: category "${issue.category}" 속성이 ${issue.actualType} 토큰을 가리킵니다 — ${issue.type} 토큰이어야 하며, 지금 값은 브라우저가 조용히 버립니다`;
    }
    return `${head}: ${issue.type} 토큰 값으로 쓸 수 없는 ${JSON.stringify(issue.value)}`;
  });
}
