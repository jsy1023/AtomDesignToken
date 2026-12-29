// Token documents arrive from the studio, theme JSON import, AI submit,
// and cloned projects, so every string interpolated into a stylesheet is
// untrusted. A value like `#fff; } body { display: none } /*` used to
// compile "successfully" into arbitrary CSS in the consumer project.
// Reject anything that can break out of its declaration instead of
// emitting it. Shared by the token compiler (save path) and the studio
// CSS export (copy path) so both refuse the same values.

export interface CssSafetyContext {
  /** Where the offending string came from, named in the error. */
  source?: string;
  /** What did not happen because of the rejection, e.g. "compiled". */
  action?: string;
}

const CSS_VARIABLE_NAME = /^--[A-Za-z0-9_-]+$/;
const CSS_IDENT = /^[A-Za-z0-9_-]+$/;

function where(ctx?: CssSafetyContext): string {
  return ctx?.source ?? 'tokens/tokens.json';
}

function nothing(ctx?: CssSafetyContext): string {
  return `nothing was ${ctx?.action ?? 'compiled'}`;
}

export function assertSafeCssValue(
  value: string,
  context: string,
  ctx?: CssSafetyContext
): void {
  const fail = (why: string): never => {
    throw new Error(
      `Unsafe CSS token value for ${context}: ${why}. Fix the token value in ${where(ctx)}; ${nothing(ctx)}.`
    );
  };
  if (/[;{}<>\\]/.test(value) || value.includes('/*') || value.includes('*/')) {
    fail('contains a character that ends the declaration (; { } < > or a comment)');
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
    fail('contains control characters');
  }
  if (/url\s*\(|expression\s*\(|javascript\s*:|@import/i.test(value)) {
    fail('url()/expression()/@import are not allowed in token values');
  }
  let depth = 0;
  let quote = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth < 0) fail('unbalanced parentheses');
    }
  }
  if (depth !== 0) fail('unbalanced parentheses');
  if (quote) fail('unterminated quote');
}

export function assertCssVariableName(
  variable: string,
  ctx?: CssSafetyContext
): void {
  if (!CSS_VARIABLE_NAME.test(variable)) {
    throw new Error(
      `Unsafe CSS variable name ${JSON.stringify(variable)} in ${where(ctx)}: expected a --custom-property name; ${nothing(ctx)}.`
    );
  }
}

export function assertCssIdent(
  id: string,
  context: string,
  pattern: RegExp = CSS_IDENT,
  ctx?: CssSafetyContext
): void {
  if (!pattern.test(id)) {
    throw new Error(
      `Unsafe ${context} ${JSON.stringify(id)} in ${where(ctx)}: expected letters, digits, - or _; ${nothing(ctx)}.`
    );
  }
}

export function assertSafeCdnUrl(url: string, ctx?: CssSafetyContext): void {
  if (!/^https?:\/\/[^\s"'()<>\\]+$/.test(url)) {
    throw new Error(
      `Unsafe font cdnUrl ${JSON.stringify(url)} in ${where(ctx)}: expected an http(s) URL without quotes or parentheses; ${nothing(ctx)}.`
    );
  }
}

/** Text interpolated inside a CSS comment must not close the comment. */
export function assertSafeCssCommentText(
  text: string,
  context: string,
  ctx?: CssSafetyContext
): void {
  if (
    text.includes('*/') ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)
  ) {
    throw new Error(
      `Unsafe ${context} ${JSON.stringify(text)} in ${where(ctx)}: names in CSS comments must not contain */ or control characters; ${nothing(ctx)}.`
    );
  }
}

const RADIUS_SCALE = new Set(['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full']);
const SHADOW_SCALE = new Set(['sm', 'md', 'lg', 'xl']);
const CSS_WIDE_KEYWORDS = new Set(['initial', 'inherit', 'unset', 'revert', 'revert-layer']);
const CSS_LENGTH = /^(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|q))$/i;

/**
 * visualTraits borderRadius/shadow are authored as token scale names
 * ("full", "sm"), variable names ("--atom-radius-full"), var()/calc()
 * references, or raw CSS lengths/shadows. Emitting the first two forms
 * verbatim produced invalid declarations (`border-radius: full;`) that
 * browsers silently drop, so submit/sync reported success while the
 * declared radius/shadow never applied. Normalize the token forms to
 * var() references and return null for values that cannot be a valid
 * declaration value (a bare word that is not a scale name).
 */
export function visualTraitCssValue(
  kind: 'borderRadius' | 'shadow',
  value: string
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/[;{}<>\\]/.test(trimmed) || trimmed.includes('/*') || trimmed.includes('*/')) return null;
  if (CSS_VARIABLE_NAME.test(trimmed)) return `var(${trimmed})`;
  if (CSS_WIDE_KEYWORDS.has(trimmed.toLowerCase())) return trimmed;
  if (kind === 'borderRadius') {
    if (RADIUS_SCALE.has(trimmed)) return `var(--atom-radius-${trimmed})`;
    if (/^(?:var|calc|min|max|clamp)\([\s\S]+\)$/.test(trimmed)) return trimmed;
    const parts = trimmed.split(/[\s/]+/).filter(Boolean);
    if (parts.length > 0 && parts.every((part) => CSS_LENGTH.test(part))) return trimmed;
    return null;
  }
  if (trimmed === 'none') return trimmed;
  if (SHADOW_SCALE.has(trimmed)) return `var(--atom-shadow-${trimmed})`;
  if (/^var\([\s\S]+\)$/.test(trimmed)) return trimmed;
  // Validate the raw shadow grammar instead of treating a digit as
  // proof of validity: "1px 2px banana" used to pass submission and
  // emit a box-shadow declaration the browser silently drops.
  return isValidRawShadowList(trimmed) ? trimmed : null;
}

const SHADOW_LENGTH = /^(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|q))$/i;
const SHADOW_COLOR_FUNCTION = /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix)\([\s\S]+\)$/i;
const SHADOW_LENGTH_FUNCTION = /^(?:calc|min|max|clamp)\([\s\S]+\)$/i;
const SHADOW_HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const CSS_NAMED_COLORS = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
    'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray ' +
    'darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
    'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
    'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
    'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
    'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
    'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue ' +
    'mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred ' +
    'midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid ' +
    'palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
    'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue ' +
    'slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white ' +
    'whitesmoke yellow yellowgreen transparent currentcolor'
  ).split(' ')
);

/** Split on separators that are not nested inside parentheses. */
function splitTopLevel(value: string, separator: ',' | ' '): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (depth < 0) return [];
    const isSeparator = separator === ',' ? ch === ',' : /\s/.test(ch);
    if (isSeparator && depth === 0) {
      if (current) parts.push(current);
      current = '';
      if (separator === ',') parts.push(',');
    } else {
      current += ch;
    }
  }
  if (depth !== 0) return [];
  if (current) parts.push(current);
  return parts;
}

function isValidRawShadowList(value: string): boolean {
  const shadows = splitTopLevel(value, ',').filter((part) => part !== ',');
  // A leading/trailing/doubled comma yields an empty shadow in CSS.
  if (shadows.length === 0 || /^\s*,|,\s*,|,\s*$/.test(value)) return false;
  return shadows.every((shadow) => {
    const tokens = splitTopLevel(shadow.trim(), ' ');
    let lengths = 0;
    let colors = 0;
    let insets = 0;
    let vars = 0;
    for (const token of tokens) {
      const lowered = token.toLowerCase();
      if (lowered === 'inset') insets += 1;
      else if (SHADOW_LENGTH.test(token) || SHADOW_LENGTH_FUNCTION.test(token)) lengths += 1;
      else if (
        SHADOW_HEX_COLOR.test(token) ||
        SHADOW_COLOR_FUNCTION.test(token) ||
        CSS_NAMED_COLORS.has(lowered)
      )
        colors += 1;
      else if (/^var\([\s\S]+\)$/i.test(token)) vars += 1;
      else return false;
    }
    // 2-4 lengths (offset-x, offset-y, blur?, spread?), at most one
    // color and one inset; var() may stand in for a length or color.
    return (
      insets <= 1 &&
      colors <= 1 &&
      lengths >= 2 &&
      lengths <= 4 &&
      lengths + vars <= 5 &&
      colors + vars <= 2
    );
  });
}
