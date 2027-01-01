import fs from 'fs';
import path from 'path';
import {
  ON_PRIMARY_DARK,
  ON_PRIMARY_LIGHT,
  accessibleTextColor,
  contrastRatio,
  parseCssColor,
  pickOnPrimaryColor,
} from '../lib/services/tokenContrast';
import { isNonProductionScanPath } from '../lib/services/nonProductionSource';
import { decodeAuthoredText, parseJsonStrict } from '../packages/figma-plugin/src/strictJson';

export interface RefactorMatch {
  file: string;
  line: number;
  original: string;
  replacement: string;
  type: 'color' | 'spacing' | 'radius' | 'typography' | 'tailwind-color' | 'color-suggestion' | 'raw-html';
  /** CIE Lab Delta-E (CIE76) to the suggested semantic token, for color-suggestion matches. */
  deltaE?: number;
  /** Semantic token path in tokens.json, e.g. theme.semantic.primary. */
  tokenPath?: string;
  /** Migration hint for raw-html matches (registered component to use instead). */
  hint?: string;
}

export interface RefactorReport {
  scannedFiles: number;
  totalMatches: number;
  fixedFiles: number;
  matches: RefactorMatch[];
  /** Entries that could not be scanned (broken symlink, cycle, unreadable). */
  errors: string[];
}

// 1. Semantic Token Replacement Rules Dictionary
export const TOKEN_REPLACEMENTS: Array<{
  pattern: RegExp;
  replacement: string | ((substring: string, ...args: any[]) => string);
  type: 'color' | 'spacing' | 'radius' | 'typography' | 'tailwind-color';
}> = [
  // A. Arbitrary Hex Colors in styles/classes
  {
    pattern: /#3182f6\b/gi,
    replacement: 'var(--accent-primary)',
    type: 'color',
  },
  {
    // blue.600 is the primary fill (AA decision 2026-12-16); the old
    // table sent the exact primary hex to the hover token, darkening
    // every migrated primary surface one step.
    pattern: /#1b64da\b/gi,
    replacement: 'var(--accent-primary)',
    type: 'color',
  },
  {
    pattern: /#1d4ed8\b/gi,
    replacement: 'var(--accent-primary-hover)',
    type: 'color',
  },
  // Status fills (AA decision 2026-12-16): success emerald.700,
  // danger rose.600, warning amber.700; the pre-AA 500 hexes migrate
  // to the semantic token like the old brand blue above, and each
  // hover step maps to its hover token.
  {
    pattern: /#(?:10b981|047857)\b/gi,
    replacement: 'var(--atom-color-success)',
    type: 'color',
  },
  {
    pattern: /#065f46\b/gi,
    replacement: 'var(--atom-color-success-hover)',
    type: 'color',
  },
  {
    pattern: /#(?:ef4444|e11d48)\b/gi,
    replacement: 'var(--atom-color-danger)',
    type: 'color',
  },
  {
    pattern: /#be123c\b/gi,
    replacement: 'var(--atom-color-danger-hover)',
    type: 'color',
  },
  {
    pattern: /#(?:f59e0b|b45309)\b/gi,
    replacement: 'var(--atom-color-warning)',
    type: 'color',
  },
  {
    pattern: /#92400e\b/gi,
    replacement: 'var(--atom-color-warning-hover)',
    type: 'color',
  },
  {
    pattern: /#111111\b/gi,
    replacement: 'var(--text-primary)',
    type: 'color',
  },
  {
    pattern: /#666666\b/gi,
    replacement: 'var(--text-secondary)',
    type: 'color',
  },
  {
    pattern: /#eaeaea\b/gi,
    replacement: 'var(--border-subtle)',
    type: 'color',
  },
  {
    pattern: /#d4d4d8\b/gi,
    replacement: 'var(--border-strong)',
    type: 'color',
  },
  {
    pattern: /#f9f9fb\b/gi,
    replacement: 'var(--bg-secondary)',
    type: 'color',
  },

  // A2. Direct Palette CSS Variable References -> Semantic Role Tokens
  {
    pattern: /var\(--atom-palette-white\)/g,
    replacement: 'var(--bg-primary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-(?:50|100)\)/g,
    replacement: 'var(--bg-secondary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-200\)/g,
    replacement: 'var(--border-subtle)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-300\)/g,
    replacement: 'var(--border-strong)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-900\)/g,
    replacement: 'var(--text-primary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-[67]00\)/g,
    replacement: 'var(--text-secondary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-gray-[45]00\)/g,
    replacement: 'var(--text-muted)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-blue-500\)/g,
    replacement: 'var(--accent-primary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-blue-600\)/g,
    replacement: 'var(--accent-primary)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-blue-700\)/g,
    replacement: 'var(--accent-primary-hover)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-emerald-(?:500|700)\)/g,
    replacement: 'var(--atom-color-success)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-emerald-800\)/g,
    replacement: 'var(--atom-color-success-hover)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-rose-(?:500|600)\)/g,
    replacement: 'var(--atom-color-danger)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-rose-700\)/g,
    replacement: 'var(--atom-color-danger-hover)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-amber-(?:500|700)\)/g,
    replacement: 'var(--atom-color-warning)',
    type: 'color',
  },
  {
    pattern: /var\(--atom-palette-amber-800\)/g,
    replacement: 'var(--atom-color-warning-hover)',
    type: 'color',
  },

  // B. Tailwind Standard Colors to Semantic Tokens
  // Text Colors
  {
    pattern: /\btext-blue-[56]00\b/g,
    replacement: 'text-(--accent-primary)',
    type: 'tailwind-color',
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-900\b/g,
    replacement: 'text-(--text-primary)',
    type: 'tailwind-color',
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-[56]00\b/g,
    replacement: 'text-(--text-secondary)',
    type: 'tailwind-color',
  },
  {
    pattern: /\btext-(gray|neutral|zinc)-400\b/g,
    replacement: 'text-(--text-muted)',
    type: 'tailwind-color',
  },

  // Background Colors
  {
    pattern: /\bbg-blue-[56]00\b/g,
    replacement: 'bg-(--accent-primary)',
    type: 'tailwind-color',
  },
  {
    pattern: /\bbg-(gray|neutral|zinc)-[51]00\b/g,
    replacement: 'bg-(--bg-secondary)',
    type: 'tailwind-color',
  },
  {
    pattern: /\bbg-(gray|neutral|zinc)-200\b/g,
    replacement: 'bg-(--bg-tertiary)',
    type: 'tailwind-color',
  },

  // Border Colors
  {
    pattern: /\bborder-(gray|neutral|zinc)-200\b/g,
    replacement: 'border-(--border-subtle)',
    type: 'tailwind-color',
  },
  {
    pattern: /\bborder-(gray|neutral|zinc)-300\b/g,
    replacement: 'border-(--border-strong)',
    type: 'tailwind-color',
  },
  {
    pattern: /\bborder-blue-[56]00\b/g,
    replacement: 'border-(--accent-primary)',
    type: 'tailwind-color',
  },

  // C. Arbitrary Inline Spacing. The prefix must be an alternation
  // group: the old character class ([p|m|px|...]) matched one letter,
  // so only bare p-[..]/m-[..] ever rewrote and px-/mt-/gap-[..]
  // arbitrary pixels survived --fix and passed --check. Values cover
  // the whole --space-* scale (aliases emitted in css/atom-ui.css).
  // Prefixes cover every spacing utility (space-x/y between children,
  // logical ps/pe/ms/me, indent, positioning inset/top/right/bottom/
  // left/start/end, scroll-m*/scroll-p*, translate-x/y — all take the
  // same spacing scale; longest first so scroll-mt is not reported as
  // its mt tail); half steps 6/10/14px are real SSOT tokens
  // (--atom-space-1-5/2-5/3-5, no --space-* alias emitted).
  // leading-[…px] is excluded: line-height tokens are unitless ratios.
  ...([[4, '--space-1'], [6, '--atom-space-1-5'], [8, '--space-2'],
    [10, '--atom-space-2-5'], [12, '--space-3'], [14, '--atom-space-3-5'],
    [16, '--space-4'], [20, '--space-5'], [24, '--space-6'], [32, '--space-8'],
    [40, '--space-10'], [48, '--space-12'], [64, '--space-16']] as const).map(
    ([px, varName]) => ({
      pattern: new RegExp(
        `\\b(scroll-m[xytrblse]|scroll-p[xytrblse]|scroll-m|scroll-p|inset-x|inset-y|inset|translate-x|translate-y|space-x|space-y|top|right|bottom|left|start|end|px|py|pt|pb|pl|pr|ps|pe|mx|my|mt|mb|ml|mr|ms|me|gap-x|gap-y|gap|indent|p|m)-\\[${px}px\\]`,
        'g',
      ),
      replacement: `$1-(${varName})`,
      type: 'spacing' as const,
    }),
  ),

  // C2. Arbitrary Inline Font Size. Exact SSOT typography sizes only
  // (xs 12 / sm 14 / base 16 / lg 18 / xl 20 / 2xl 24 / 3xl 30 /
  // 4xl 36); off-scale sizes stay for a human call. The length: type
  // hint keeps Tailwind from reading text-(--var) as a color.
  ...([[12, 'xs'], [14, 'sm'], [16, 'base'], [18, 'lg'], [20, 'xl'],
    [24, '2xl'], [30, '3xl'], [36, '4xl']] as const).map(([px, name]) => ({
    pattern: new RegExp(`\\btext-\\[${px}px\\]`, 'g'),
    replacement: `text-[length:var(--atom-typography-${name})]`,
    type: 'typography' as const,
  })),

  // D. Arbitrary Inline Radius. Values are the exact SSOT radius
  // scale (palette.radius: none 0 / xs 2 / sm 4 / md 8 / lg 12 /
  // xl 16 / 2xl 24 / full 9999); the old table shifted every step
  // up (8px -> --radius-lg = 12px), so --fix enlarged corners, and
  // directional rounded-t-[…]/rounded-tl-[…] survived --check.
  // Off-scale values (6px) stay for a human call.
  ...([[0, 'none'], [2, 'xs'], [4, 'sm'], [8, 'md'], [12, 'lg'], [16, 'xl'], [24, '2xl'], [9999, 'full']] as const).map(
    ([px, name]) => ({
      pattern: new RegExp(
        `\\b(rounded(?:-(?:tl|tr|bl|br|ss|se|es|ee|t|r|b|l|s|e))?)-\\[${px}px\\]`,
        'g',
      ),
      replacement: `$1-(--radius-${name})`,
      type: 'radius' as const,
    }),
  ),
];


// ---------------------------------------------------------------------------
// Refactor engine v2: intelligent nearest-semantic-token recommendation.
// Arbitrary hex colors that miss the fixed table above are matched against
// the semantic tokens in tokens/tokens.json (palette refs resolved) by
// CIE Lab Delta-E (CIE76), so e.g. #1c64db recommends the primary token
// instead of being left as an unreported hardcoding. --suggest reports
// every recommendation; --fix only rewrites close matches
// (deltaE <= SUGGESTION_FIX_MAX_DELTA_E) so a far-off brand color is never
// silently recolored — it stays a reported suggestion for a human call.
// ---------------------------------------------------------------------------

export const SUGGESTION_FIX_MAX_DELTA_E = 15;

export interface SemanticColorToken {
  /** DTCG path, e.g. theme.semantic.text.primary */
  path: string;
  /** CSS variable the replacement references, e.g. --atom-text-primary */
  cssVar: string;
  /** Resolved hex value from the palette, e.g. #0f172a */
  value: string;
}

export interface SemanticTokenSuggestion extends SemanticColorToken {
  replacement: string;
  deltaE: number;
}

// Semantic path (under theme.semantic) -> CSS variable emitted in
// css/atom-ui.css. Order doubles as the tie-break priority when several
// semantic tokens resolve to the same palette value (white is surface,
// on-primary and inverse at once; a stray #ffffff is a surface first).
const SEMANTIC_CSS_VARS: Array<[string, string]> = [
  ['primary', '--accent-primary'],
  ['success', '--atom-color-success'],
  ['danger', '--atom-color-danger'],
  ['warning', '--atom-color-warning'],
  ['text.primary', '--atom-text-primary'],
  ['text.secondary', '--atom-text-secondary'],
  ['text.muted', '--atom-text-muted'],
  ['surface.primary', '--atom-bg-primary'],
  ['surface.card', '--atom-bg-surface'],
  ['surface.muted', '--atom-bg-muted'],
  ['border.subtle', '--atom-border-subtle'],
  ['border.strong', '--atom-border-strong'],
  ['secondary', '--atom-color-secondary'],
  ['text.onPrimary', '--atom-text-on-primary'],
  ['text.inverse', '--atom-text-inverse'],
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Resolve a DTCG $value that may be a {palette.color.blue.600} reference chain. */
function resolveTokenValue(doc: unknown, value: unknown, depth = 0): string | null {
  if (typeof value !== 'string' || depth > 8) return null;
  const ref = value.match(/^\{(.+)\}$/)?.[1];
  if (!ref) return value;
  let node: unknown = doc;
  for (const part of ref.split('.')) {
    if (!isRecord(node)) return null;
    node = node[part];
  }
  return isRecord(node) ? resolveTokenValue(doc, node.$value, depth + 1) : null;
}

// Semantic path -> active preset token key. The compiled CSS applies the
// active preset over the base semantics in :root (buildPresetCssVars), so
// suggestions must judge the preset value the consumer actually sees:
// judging the base blue primary in a warm-orange project made --fix
// rewrite #2563eb to var(--accent-primary) — rendering amber — while
// reporting a close Delta-E to a blue that never reaches the screen.
// Mirrors the preset mapping in tokenContrast's audit.
const PRESET_TOKEN_KEYS: Record<string, string> = {
  primary: 'primary',
  success: 'statusSuccess',
  danger: 'statusDanger',
  warning: 'statusWarning',
  'text.primary': 'textPrimary',
  'text.secondary': 'textSecondary',
  'text.muted': 'textMuted',
  'surface.primary': 'bgPrimary',
  'surface.card': 'bgSecondary',
  'surface.muted': 'bgSecondary',
  'border.subtle': 'borderSubtle',
  'border.strong': 'borderStrong',
  // Preset compile emits the preset background as inverse text.
  'text.inverse': 'bgPrimary',
};

/**
 * Semantic color tokens from a parsed tokens.json, values resolved through
 * the palette and the active theme preset. Unknown/custom semantic paths
 * are skipped: only variables the compiled CSS actually emits may be
 * recommended.
 */
export function semanticColorTokens(tokensDoc: unknown): SemanticColorToken[] {
  if (!isRecord(tokensDoc) || !isRecord(tokensDoc.theme) || !isRecord(tokensDoc.theme.semantic)) {
    return [];
  }
  const semantic = tokensDoc.theme.semantic;
  const presets = isRecord(tokensDoc.theme.presets) ? tokensDoc.theme.presets : {};
  const activeId = tokensDoc.theme.activeThemeId;
  const preset = typeof activeId === 'string' && isRecord(presets[activeId])
    ? presets[activeId]
    : null;
  const presetTokens = preset && isRecord(preset.tokens) ? preset.tokens : {};
  const presetValue = (key: string): string | null => {
    const node = presetTokens[key];
    return isRecord(node) ? resolveTokenValue(tokensDoc, node.$value) : null;
  };
  // Preset compile AA-adjusts text roles against the preset surfaces and
  // derives on-primary from the primary fill; judge those rendered values.
  const surfaces = [presetValue('bgPrimary'), presetValue('bgSecondary')]
    .filter((v): v is string => !!v && !!parseCssColor(v));
  const presetPrimary = presetValue('primary')
    ?? (preset ? resolveTokenValue(tokensDoc, preset.brandColor) : null);
  const tokens: SemanticColorToken[] = [];
  for (const [relPath, cssVar] of SEMANTIC_CSS_VARS) {
    let node: unknown = semantic;
    for (const part of relPath.split('.')) {
      node = isRecord(node) ? node[part] : undefined;
    }
    if (!isRecord(node)) continue;
    let value = resolveTokenValue(tokensDoc, node.$value);
    if (preset) {
      if (relPath === 'primary' && presetPrimary) {
        value = presetPrimary;
      } else if (relPath === 'secondary') {
        value = presetValue('secondary') ?? presetValue('bgSecondary') ?? value;
      } else if (relPath === 'text.onPrimary' && presetPrimary && parseCssColor(presetPrimary)) {
        const pickedOnPrimary = pickOnPrimaryColor(presetPrimary);
        value = pickedOnPrimary === ON_PRIMARY_DARK
          ? resolveTokenValue(tokensDoc, '{palette.color.gray.900}') ?? ON_PRIMARY_DARK
          : pickedOnPrimary === ON_PRIMARY_LIGHT
            ? resolveTokenValue(tokensDoc, '{palette.color.neutral.white}') ?? '#ffffff'
            : pickedOnPrimary;
      } else if (PRESET_TOKEN_KEYS[relPath]) {
        const override = presetValue(PRESET_TOKEN_KEYS[relPath]);
        if (override) {
          value = relPath.startsWith('text.') && surfaces.length
            && parseCssColor(override)
            && Math.min(...surfaces.map((bg) => contrastRatio(override, bg))) < 4.5
            ? accessibleTextColor(override, surfaces)
            : override;
        }
      }
    }
    if (value && parseCssColor(value)) {
      tokens.push({ path: `theme.semantic.${relPath}`, cssVar, value: value.toLowerCase() });
    }
  }
  return tokens;
}

/** Parse #rgb / #rrggbb (and #rrggbbaa only when fully opaque). */
export function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const match = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 8) {
    if (digits.slice(6).toLowerCase() !== 'ff') return null;
    digits = digits.slice(0, 6);
  }
  if (digits.length === 3) digits = digits.split('').map((c) => c + c).join('');
  const n = parseInt(digits, 16);
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

/** sRGB hex -> CIE L*a*b* (D65). */
export function hexToLab(hex: string): { l: number; a: number; b: number } | null {
  const rgb = parseHexColor(hex);
  if (!rgb) return null;
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = linear(rgb.r);
  const g = linear(rgb.g);
  const b = linear(rgb.b);
  // sRGB -> XYZ (D65), then XYZ -> Lab against the D65 white point.
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** CIE76 Delta-E between two hex colors; null when either is unparseable. */
export function deltaE(hexA: string, hexB: string): number | null {
  const labA = hexToLab(hexA);
  const labB = hexToLab(hexB);
  if (!labA || !labB) return null;
  return Math.sqrt((labA.l - labB.l) ** 2 + (labA.a - labB.a) ** 2 + (labA.b - labB.b) ** 2);
}

/**
 * Usage role of a hardcoded color, when the surrounding code says so.
 * A token from the wrong role is not a close match however small the
 * Delta-E: a dark panel bound to text.secondary flips light in a dark
 * theme (text tokens lighten for readability), and white text bound to
 * surface.primary flips dark and disappears. Accent fills (primary,
 * success, danger, warning, secondary) serve every role.
 */
export type SemanticColorRole = 'background' | 'text' | 'border' | 'fill';

const ACCENT_SEMANTIC_PATHS = new Set([
  'theme.semantic.primary',
  'theme.semantic.success',
  'theme.semantic.danger',
  'theme.semantic.warning',
  'theme.semantic.secondary',
]);

function tokenServesRole(path: string, role: SemanticColorRole): boolean {
  if (ACCENT_SEMANTIC_PATHS.has(path)) return true;
  switch (role) {
    case 'background':
      return path.startsWith('theme.semantic.surface.');
    case 'text':
    case 'fill':
      // Icon fill/stroke follows the text color it sits beside.
      return path.startsWith('theme.semantic.text.');
    case 'border':
      return path.startsWith('theme.semantic.border.');
  }
}

/**
 * Role implied by the code immediately before a hex literal: a Tailwind
 * arbitrary-value utility (bg-[#…], hover:text-[#…], border-t-[#…]), an
 * arbitrary property ([background:#…]), or a CSS/inline-style property
 * (backgroundColor: "#…", color: #…). Null when the context says nothing
 * (a bare hex constant), keeping the unfiltered nearest-token behavior.
 */
export function semanticColorRoleForContext(beforeHex: string): SemanticColorRole | null {
  const utility = beforeHex.match(/([a-z][a-z-]*)-\[\s*$/)?.[1];
  if (utility) {
    if (utility === 'bg' || utility === 'from' || utility === 'via' || utility === 'to') return 'background';
    if (utility === 'text' || utility === 'placeholder' || utility === 'caret' || utility === 'decoration') return 'text';
    if (utility === 'border' || utility.startsWith('border-') || utility === 'ring' || utility === 'outline' || utility === 'divide') return 'border';
    if (utility === 'fill' || utility === 'stroke' || utility === 'accent') return 'fill';
    return null;
  }
  const property = beforeHex.match(
    /(background(?:-color|Color)?|border(?:-[a-z]+)?-color|borderColor|color|fill|stroke)\s*:\s*["']?\s*$/,
  )?.[1];
  if (property) {
    if (property.startsWith('background')) return 'background';
    if (property.startsWith('border')) return 'border';
    if (property === 'color') return 'text';
    return 'fill';
  }
  return null;
}

/** Nearest semantic token for an arbitrary hex, by Delta-E. */
export function suggestNearestSemanticToken(
  hex: string,
  tokensDoc: unknown,
  role?: SemanticColorRole | null,
): SemanticTokenSuggestion | null {
  if (!parseHexColor(hex)) return null;
  let best: SemanticTokenSuggestion | null = null;
  let bestDistance = Infinity;
  for (const token of semanticColorTokens(tokensDoc)) {
    if (role && !tokenServesRole(token.path, role)) continue;
    const distance = deltaE(hex, token.value);
    if (distance === null) continue;
    // Strict < on the unrounded distance: SEMANTIC_CSS_VARS order breaks
    // exact ties deterministically (white = surface before inverse).
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { ...token, replacement: `var(${token.cssVar})`, deltaE: Math.round(distance * 100) / 100 };
    }
  }
  return best;
}

// Raw HTML interactive tags -> registered component migration hints.
// components/ui itself is exempt (it is where the raw tags legitimately
// live); everywhere else these are Zero-Raw-HTML violations.
export const RAW_HTML_HINTS: Record<string, { component: string; installId: string; note: string }> = {
  button: { component: 'Button', installId: 'button', note: 'variant/size/loading props replace ad-hoc classes' },
  input: { component: 'Input', installId: 'input', note: 'label/helperText/error props included' },
  select: { component: 'Select', installId: 'select', note: 'or NativeSelect for native option children' },
  textarea: { component: 'Textarea', installId: 'textarea', note: 'label/helperText/error props included' },
  table: { component: 'Table', installId: 'table', note: 'TableHeader/TableBody/TableRow/TableHead/TableCell parts' },
};

const RAW_HTML_PATTERN = /<(button|input|select|textarea|table)(?=[\s>/])/g;
const ARBITRARY_HEX_PATTERN = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi;
// Hex literals the fixed table already rewrites; suggestions must not
// double-report them.
const FIXED_HEX_LITERALS = new Set([
  '#3182f6', '#1b64da', '#1d4ed8', '#111111', '#666666', '#eaeaea', '#d4d4d8', '#f9f9fb',
  '#10b981', '#047857', '#065f46', '#ef4444', '#e11d48', '#be123c',
  '#f59e0b', '#b45309', '#92400e',
]);

// Same source surface analyze scans (projectAnalyzer SOURCE_EXTENSIONS):
// a narrower set here let hardcoded values in .scss/.less/SFC/.mts
// screens pass `refactor --check` without ever being opened.
const SCAN_EXTENSIONS = new Set([
  '.tsx', '.jsx', '.ts', '.js', '.mts', '.cts', '.mjs', '.cjs',
  '.css', '.scss', '.sass', '.less', '.vue', '.svelte', '.astro', '.html',
]);
const IGNORE_DIRS = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'coverage', '.gemini']);
// Files that define the token roots or theme palettes themselves (must keep raw hex/css values)
const IGNORE_FILES = new Set([
  'globals.css',
  'atom-ui.css',
  'tokens.css',
  'token.json',
  'tokens.json',
  'tokens.ts',
  'awesomeThemes.ts',
  'refactorEngine.ts',
  'studioData.ts',
  'paletteData.ts',
  'themeData.ts',
  'ThemeTokens.ts',
  'StudioThemeManager.tsx',
  // StudioThemeManager split panes/constants (1219 Task 5): same raw
  // theme-palette hex the manager file above was already exempt for.
  'ThemeListPane.tsx',
  'ThemeWorkbench.tsx',
  'themeManagerConstants.ts',
  'PaletteScaleGeneratorModal.tsx',
  // Token-data definitions: defaultValue/palette hex are the data itself
  // (fed to color inputs and token tables), rewriting them to var()
  // would corrupt the values consumers read back.
  'componentTokens.ts',
  'themeEditorDefaults.ts',
]);

/**
 * A hex literal that is not a hardcoded surface color:
 * - `var(--atom-color-success, #047857)` — the fallback is what renders
 *   when the token CSS is absent; rewriting it to the same var() is
 *   circular and removes that resilience.
 * - `color-mix(in srgb, var(--atom-color-primary) 88%, #000000)` — the
 *   hex is a shading ingredient, not a color choice.
 * - `&#123;` — an HTML entity, not a color at all.
 * Line-local heuristic, same spirit as maskComments.
 */
// CSS keywords that legitimately precede/follow a hex inside a shorthand
// value (`1px solid #2563eb`); any other word around a hex means the hex
// is being talked about, not applied.
const CSS_HEX_NEIGHBOR_KEYWORDS = new Set([
  'solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset',
  'outset', 'thin', 'medium', 'thick',
]);

/**
 * A hex mentioned in prose — copy strings ("배경 #2563eb 사용",
 * "#3182f6 is our brand color") or JSX text — is not a hardcoded style.
 * Comments are already masked, but string contents stay visible for
 * className/style values, so without this check --fix rewrote the copy
 * itself to `var(--accent-primary)`. Style contexts never have a plain
 * word directly before the hex (they end in `:`, `(`, `[`, `,`, a quote,
 * a length, or a shorthand keyword) nor a word directly after it
 * (gradient stops are followed by a position, values by `;`/`"`/`)`).
 */
// CSS properties whose value can be a bare hex (`color: #2563eb`).
// A colon label outside this set — or a Korean label, or a label with a
// prose word in front of it ("Brand color: #2563eb") — is copy naming a
// color, not a declaration applying one. Custom properties (--brand:),
// SCSS/Less variables ($brand: / @brand:) and Tailwind arbitrary
// properties ([color:#2563eb], no space after the colon) stay style.
const CSS_HEX_VALUE_PROPERTIES = new Set([
  'color', 'background', 'background-color', 'border', 'border-color',
  'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-top-color', 'border-right-color', 'border-bottom-color',
  'border-left-color', 'border-block', 'border-inline', 'outline',
  'outline-color', 'fill', 'stroke', 'box-shadow', 'text-shadow',
  'caret-color', 'accent-color', 'column-rule', 'column-rule-color',
  'text-decoration-color', 'scrollbar-color', 'flood-color',
  'lighting-color', 'stop-color', '-webkit-text-fill-color',
]);

// Object keys / JSX attributes whose string value is data or copy being
// stored/shown, never a style being applied: an id that happens to look
// like a hex, a label naming a spacing class, a name equal to a utility
// class. Style-bearing keys (color, background, className, class, style,
// data-color, value/defaultValue of a color input) are deliberately absent.
const DATA_STRING_KEYS = new Set([
  'id', 'key', 'name', 'label', 'title', 'description', 'text', 'message',
  'placeholder', 'alt', 'children', 'content', 'code', 'snippet', 'slug',
  'type', 'href', 'src', 'action',
  'aria-label', 'aria-description',
  'data-id', 'data-key', 'data-name', 'data-label', 'data-title',
]);

/**
 * A match inside a data/copy string value is not hardcoded styling:
 * `{id:'#1b64da', label:'p-[16px] 안내', name:'text-blue-500'}` had its
 * id, copy, and name silently tokenized by --fix (ok:true) because only
 * hex matches had a prose guard and it did not know data keys. Two
 * line-local signals, same spirit as isProseHexContext: the string is
 * assigned to a data/copy key, or the enclosing string segment contains
 * Korean copy (class strings and style values never do).
 */
export function isDataStringContext(line: string, at: number, matchLength: number): boolean {
  const before = line.slice(0, at);
  const keyed = /(?:^|[\s{,(;])([A-Za-z_$][\w$-]*)\s*[:=]\s*["'`][^"'`]*$/.exec(before);
  if (keyed && DATA_STRING_KEYS.has(keyed[1])) return true;
  // Enclosing string segment: from the last quote before the match to
  // the next quote after it. Korean inside that segment means the match
  // is mentioned in copy, not applied as a class/style.
  const quoteAt = Math.max(
    before.lastIndexOf('"'),
    before.lastIndexOf("'"),
    before.lastIndexOf('`'),
  );
  if (quoteAt !== -1) {
    const after = line.slice(at + matchLength);
    const closeAt = after.search(/["'`]/);
    const segment = line.slice(quoteAt + 1, closeAt === -1 ? line.length : at + matchLength + closeAt);
    if (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(segment)) return true;
  }
  return false;
}

export function isProseHexContext(line: string, at: number, hexLength: number): boolean {
  const before = line.slice(0, at);
  const after = line.slice(at + hexLength);
  // A bare hex shown as display copy — a swatch label naming its own
  // color (`<span>#2563eb</span>`), a tooltip/aria/placeholder naming it
  // (`title="#2563eb"`), or CSS generated content (`content: "#2563eb"`)
  // — has no neighbouring word for the checks below, yet rewriting it
  // changes the text the user reads, not a style. Style strings keep
  // moving: `color: "#2563eb"`, `defaultValue="#2563eb"` (color input),
  // `data-color="#2563eb"` are values, not copy.
  if (/>\s*$/.test(before) && /^\s*</.test(after)) return true;
  if (/(?:^|[\s{(,])(?:title|aria-label|aria-description|placeholder|alt|label|children)\s*[:=]\s*["']$/.test(before)) {
    return true;
  }
  if (/(?:^|[\s{;])content\s*:\s*["']$/.test(before)) return true;
  const beforeWord = /([A-Za-z\uAC00-\uD7A3]+)\s+$/.exec(before);
  if (beforeWord && !CSS_HEX_NEIGHBOR_KEYWORDS.has(beforeWord[1].toLowerCase())) {
    return true;
  }
  const afterWord = /^\s+([A-Za-z\uAC00-\uD7A3]+)/.exec(line.slice(at + hexLength));
  if (afterWord && !CSS_HEX_NEIGHBOR_KEYWORDS.has(afterWord[1].toLowerCase())) {
    return true;
  }
  // Colon-labelled copy: "브랜드 색상: #2563eb", "Brand color: #2563eb".
  // The colon breaks the plain-word check above, so the label itself is
  // judged: Korean, non-property, capitalised, or preceded by another
  // word means prose; a bare lowercase property after `{`, `;`, a quote
  // or line start is a declaration.
  const colonLabel = /([A-Za-z\uAC00-\uD7A3][\w\uAC00-\uD7A3-]*)\s*:\s+$/.exec(before);
  if (colonLabel) {
    const label = colonLabel[1];
    const labelAt = colonLabel.index;
    const labelPrefix = before.slice(0, labelAt);
    const isVariable = /(?:--|\$|@)$/.test(labelPrefix);
    if (!isVariable) {
      if (/[\uAC00-\uD7A3]/.test(label)) return true;
      if (label !== label.toLowerCase()) return true;
      if (!CSS_HEX_VALUE_PROPERTIES.has(label) && !label.includes('color')) return true;
      if (/[A-Za-z\uAC00-\uD7A3]+\s+$/.test(labelPrefix)) return true;
    }
  }
  // Parenthesised copy: "브랜드 (#2563eb) 사용". Style functions put the
  // hex right after `name(` with no space before the paren
  // (linear-gradient(#2563eb, …)), so a spaced paren pair is prose.
  if (/\s\(\s*$/.test(before) && /^\s*\)/.test(line.slice(at + hexLength))) {
    return true;
  }
  return false;
}

export function isNonColorHexContext(line: string, at: number, hexLength = 0): boolean {
  if (line[at - 1] === '&') return true;
  const prefix = line.slice(0, at);
  // References, not colors: a hex-shaped URL fragment
  // (https://example.com/#3182f6, /docs/guide#3182f6,
  // url(/sprites.svg#3182f6)), an anchor/asset attribute value
  // (href="#eaeaea", src="/icon.svg#3182f6"), or a CSS id selector
  // (#eaeaea { ... }, #eaeaea:hover { ... }) names a target, and
  // rewriting it breaks the link/selector while reporting success.
  // A style value never sits directly after `/` or inside an unclosed
  // url( / href=" / src=" on the same line, and never opens a block.
  if (line[at - 1] === '/') return true;
  if (/(?:href|src|action)\s*=\s*["'][^"']*$/.test(prefix)) return true;
  if (/url\(\s*["']?[^)]*$/.test(prefix)) return true;
  if (hexLength > 0) {
    const after = line.slice(at + hexLength);
    if (/^\s*\{/.test(after)) return true;
    if (/^:[a-z-]+(?:\([^)]*\))?\s*\{/.test(after)) return true;
    if (/^\.[A-Za-z_-]/.test(after)) return true;
  }
  if (/var\(\s*--[\w-]+\s*,\s*$/.test(prefix)) return true;
  const mixAt = prefix.lastIndexOf('color-mix(');
  if (mixAt !== -1) {
    let depth = 0;
    for (let i = mixAt; i < prefix.length; i++) {
      if (prefix[i] === '(') depth++;
      else if (prefix[i] === ')') depth--;
    }
    if (depth > 0) return true;
  }
  return false;
}

/**
 * Blank out comment text (same length, newlines kept) so hardcoding
 * mentioned in a comment — "brand was #3182f6 before tokens", a commented
 * out <button>, a JSX {/* ... *\/} block — is neither reported nor
 * rewritten by --fix. String/template contents stay visible (a className
 * template is real UI), and comment markers inside strings (the // in
 * "https://…") do not start a comment. Heuristic, not a parser: a quote
 * in JSX text can hide a trailing comment on that line, which only keeps
 * today's false positive instead of creating a false negative in code.
 */
export function maskComments(content: string, ext: string): string {
  const lineComments = ext !== '.css' && ext !== '.html';
  const blockComments = ext !== '.html';
  // SFC templates (Vue/Svelte/Astro) carry HTML comments next to their
  // script/style blocks; a retired brand recorded in one is history,
  // not evidence, exactly as in plain .html.
  const htmlComments = ext === '.html' || ext === '.vue' || ext === '.svelte' || ext === '.astro';
  const out = content.split('');
  let state: 'code' | 'line' | 'block' | 'html' | 'single' | 'double' | 'template' = 'code';
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1] ?? '';
    if (state === 'line') {
      if (ch === '\n') state = 'code';
      else out[i] = ' ';
    } else if (state === 'block') {
      if (ch !== '\n') out[i] = ' ';
      if (ch === '*' && next === '/') {
        out[i + 1] = ' ';
        i++;
        state = 'code';
      }
    } else if (state === 'html') {
      if (ch !== '\n') out[i] = ' ';
      if (content.startsWith('-->', i)) {
        out[i + 1] = ' ';
        out[i + 2] = ' ';
        i += 2;
        state = 'code';
      }
    } else if (state === 'single' || state === 'double' || state === 'template') {
      const quote = state === 'single' ? "'" : state === 'double' ? '"' : '`';
      if (ch === '\\') i++; // escaped char cannot close the string
      else if (ch === quote) state = 'code';
      else if (ch === '\n' && state !== 'template') state = 'code';
    } else if (lineComments && ch === '/' && next === '/') {
      out[i] = ' ';
      out[i + 1] = ' ';
      i++;
      state = 'line';
    } else if (blockComments && ch === '/' && next === '*') {
      out[i] = ' ';
      out[i + 1] = ' ';
      i++;
      state = 'block';
    } else if (htmlComments && content.startsWith('<!--', i)) {
      out[i] = out[i + 1] = out[i + 2] = out[i + 3] = ' ';
      i += 3;
      state = 'html';
    } else if (ch === "'") state = 'single';
    else if (ch === '"') state = 'double';
    else if (ch === '`' && ext !== '.css' && ext !== '.html') state = 'template';
  }
  return out.join('');
}

/**
 * Blank out string/template literal contents (same length, newlines
 * kept) for the raw-html pass: a `<button>` inside a code-sample string
 * (FileExplorerBlock's displayed file content, docs snippets) is text
 * being shown, not a rendered raw tag, while the same tag in JSX is.
 * Template `${...}` interpolations stay visible — real JSX can live
 * there. Heuristic like maskComments: an apostrophe in JSX text can
 * start a fake string and hide a later tag on that line, which only
 * keeps a false negative in prose, never a false positive in code.
 */
export function maskStringLiterals(content: string): string {
  const out = content.split('');
  // Stack of template-interpolation brace depths; empty = plain code.
  const interpDepths: number[] = [];
  let state: 'code' | 'single' | 'double' | 'template' = 'code';
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (state === 'single' || state === 'double') {
      const quote = state === 'single' ? "'" : '"';
      if (ch !== '\n') out[i] = ' ';
      if (ch === '\\') {
        if (content[i + 1] && content[i + 1] !== '\n') out[i + 1] = ' ';
        i++;
      } else if (ch === quote || ch === '\n') state = 'code';
    } else if (state === 'template') {
      if (ch === '\\') {
        out[i] = ' ';
        if (content[i + 1] && content[i + 1] !== '\n') out[i + 1] = ' ';
        i++;
      } else if (ch === '`') {
        out[i] = ' ';
        state = 'code';
      } else if (ch === '$' && content[i + 1] === '{') {
        out[i] = ' ';
        out[i + 1] = ' ';
        i++;
        interpDepths.push(1);
        state = 'code';
      } else if (ch !== '\n') out[i] = ' ';
    } else if (ch === "'") {
      out[i] = ' ';
      state = 'single';
    } else if (ch === '"') {
      out[i] = ' ';
      state = 'double';
    } else if (ch === '`') {
      out[i] = ' ';
      state = 'template';
    } else if (interpDepths.length > 0 && (ch === '{' || ch === '}')) {
      const top = interpDepths.length - 1;
      interpDepths[top] += ch === '{' ? 1 : -1;
      if (interpDepths[top] === 0) {
        interpDepths.pop();
        out[i] = ' ';
        state = 'template';
      }
    }
  }
  return out.join('');
}

export interface RefactorScanOptions {
  fix?: boolean;
  verbose?: boolean;
  /**
   * Report arbitrary hex colors with their nearest semantic token
   * (Delta-E). With fix, close matches (deltaE <=
   * SUGGESTION_FIX_MAX_DELTA_E) are rewritten; far matches stay reported.
   * Opt-in so the default --check gate keeps its fixed-table semantics.
   */
  suggest?: boolean;
  /** Parsed tokens/tokens.json used for suggestions (loaded from tokensPath when omitted). */
  tokensDoc?: unknown;
  /** Path to tokens/tokens.json; defaults to <cwd>/tokens/tokens.json. */
  tokensPath?: string;
  /** Report raw <button>/<input>/<select>/<textarea>/<table> with migration hints. Never auto-fixed. */
  rawHtmlHints?: boolean;
  /**
   * Boundary fix writes must stay inside (realpath). Scanning discovers
   * files the user never named, so a symlinked file or directory that
   * resolves outside this root is reported, not rewritten — the report
   * would otherwise name only the in-project link while an outside
   * file changed. Defaults to rootDir; the CLI passes the project cwd
   * so links between project directories (app/ -> shared/) still fix.
   */
  writeRoot?: string;
}

export function scanAndRefactorDirectory(
  rootDir: string,
  options: RefactorScanOptions = {}
): RefactorReport {
  let suggestionTokens: unknown = options.tokensDoc;
  if (options.suggest && suggestionTokens === undefined) {
    try {
      const tokensPath = options.tokensPath ?? path.join(process.cwd(), 'tokens', 'tokens.json');
      suggestionTokens = parseJsonStrict(fs.readFileSync(tokensPath));
    } catch {
      suggestionTokens = null;
    }
  }
  const report: RefactorReport = {
    scannedFiles: 0,
    totalMatches: 0,
    fixedFiles: 0,
    matches: [],
    errors: [],
  };
  // A suggest run whose tokens cannot load (missing/malformed
  // tokens.json, or no semantic color tokens in it) used to skip the
  // arbitrary-hex pass silently and report 0 patterns over hardcoded
  // hex — the wider gate never ran. Surface it as a scan error so
  // callers (CLI --check --suggest, MCP audit_project) cannot pass.
  if (options.suggest && semanticColorTokens(suggestionTokens).length === 0) {
    report.errors.push(
      'suggest pass skipped: no semantic color tokens could be loaded from tokens/tokens.json (missing, malformed, or empty theme.semantic)',
    );
  }
  // Real paths of directories already entered: a symlinked cycle
  // (src/loop -> project root) recursed until statSync blew up, and a
  // directory linked from two places was scanned/fixed twice.
  const visitedDirs = new Set<string>();
  let realWriteRoot: string | null = null;
  try {
    realWriteRoot = fs.realpathSync(options.writeRoot ?? rootDir);
  } catch { /* missing root: walk() reports it */ }
  const scanError = (at: string, err: unknown) => {
    const rel = path.relative(process.cwd(), at) || at;
    report.errors.push(`${rel}: ${err instanceof Error ? err.message : String(err)}`);
  };

  function walk(currentPath: string) {
    let stats: fs.Stats;
    try {
      stats = fs.statSync(currentPath);
    } catch (err) {
      // A broken symlink is an unscanned entry, not a reason to crash
      // the whole run (after --fix already rewrote earlier files).
      scanError(currentPath, err);
      return;
    }
    if (stats.isDirectory()) {
      const dirName = path.basename(currentPath);
      if (IGNORE_DIRS.has(dirName)) return;
      let real: string;
      try {
        real = fs.realpathSync(currentPath);
      } catch (err) {
        scanError(currentPath, err);
        return;
      }
      if (visitedDirs.has(real)) {
        report.errors.push(
          `${path.relative(process.cwd(), currentPath) || currentPath}: directory already scanned (symlink cycle or duplicate link); skipped`
        );
        return;
      }
      visitedDirs.add(real);
      let entries: string[];
      try {
        entries = fs.readdirSync(currentPath);
      } catch (err) {
        scanError(currentPath, err);
        return;
      }
      for (const entry of entries) {
        walk(path.join(currentPath, entry));
      }
    } else if (stats.isFile()) {
      const fileName = path.basename(currentPath);
      if (IGNORE_FILES.has(fileName)) return;
      // Tests/fixtures/vendor/minified files are not screens: --fix
      // rewriting them corrupts assertion strings and third-party
      // code. Relative to the named root, so an explicit `tests`
      // target (or single file) is still scanned as requested.
      if (isNonProductionScanPath(path.relative(rootDir, currentPath))) return;

      const ext = path.extname(currentPath).toLowerCase();
      if (!SCAN_EXTENSIONS.has(ext)) return;

      let content: string;
      try {
        content = decodeAuthoredText(fs.readFileSync(currentPath));
      } catch (err) {
        scanError(currentPath, err);
        return;
      }
      report.scannedFiles++;
      let modifiedContent = content;
      let hasFileChanges = false;

      const lines = content.split('\n');
      const ignoredLineIndices = new Set<number>();
      let inIgnoreBlock = false;

      lines.forEach((line, idx) => {
        if (line.includes('atom-ignore-start')) {
          inIgnoreBlock = true;
        }
        if (inIgnoreBlock || line.includes('atom-ignore')) {
          ignoredLineIndices.add(idx);
        }
        if (line.includes('atom-ignore-next-line') && idx + 1 < lines.length) {
          ignoredLineIndices.add(idx + 1);
        }
        if (line.includes('atom-ignore-end')) {
          inIgnoreBlock = false;
        }
      });

      const updatedLines = [...lines];
      // Comment-blanked twin of updatedLines (same lengths): every pass
      // scans this so comments are never reported or rewritten, and each
      // fix is spliced into both lines to keep match offsets aligned.
      const updatedMaskedLines = maskComments(content, ext).split('\n');
      const spliceBoth = (lineIndex: number, at: number, length: number, replacement: string) => {
        updatedLines[lineIndex] =
          updatedLines[lineIndex].slice(0, at) + replacement + updatedLines[lineIndex].slice(at + length);
        updatedMaskedLines[lineIndex] =
          updatedMaskedLines[lineIndex].slice(0, at) + replacement + updatedMaskedLines[lineIndex].slice(at + length);
        hasFileChanges = true;
      };

      TOKEN_REPLACEMENTS.forEach((rule) => {
        const globalPattern = new RegExp(rule.pattern.source, rule.pattern.flags);
        const singlePattern = new RegExp(
          rule.pattern.source,
          rule.pattern.flags.replace('g', ''),
        );
        updatedMaskedLines.forEach((maskedLine, lineIndex) => {
          if (ignoredLineIndices.has(lineIndex)) return;
          const found = [...maskedLine.matchAll(globalPattern)];
          if (found.length === 0) return;
          const fixes = found
            .filter(
              (match) =>
                !isDataStringContext(maskedLine, match.index ?? 0, match[0].length) &&
                (!match[0].startsWith('#') ||
                  (!isNonColorHexContext(maskedLine, match.index ?? 0, match[0].length) &&
                    !isProseHexContext(maskedLine, match.index ?? 0, match[0].length))),
            )
            .map((match) => {
              const at = match.index ?? 0;
              // Expand $1-style replacements against the actual match so the
              // report shows p-(--space-4), not the raw $1 template.
              const replacement = match[0].replace(singlePattern, rule.replacement as any);
              // Fixed-table color rules are role-blind (#111111 ->
              // var(--text-primary)); applied to a background they bind it
              // to a text token that flips light in dark themes. When the
              // usage role is known and conflicts, report without fixing
              // so --check keeps flagging it for a human call.
              const usageRole = semanticColorRoleForContext(maskedLine.slice(0, at));
              const replacementRole = replacement.match(
                /var\(--(?:atom-)?(text|bg|border)-/,
              )?.[1];
              const roleConflict =
                !!usageRole &&
                !!replacementRole &&
                replacementRole !== (usageRole === 'background' ? 'bg' : usageRole) &&
                !(usageRole === 'fill' && replacementRole === 'text');
              return { at, original: match[0], replacement, roleConflict };
            });
          for (const fix of fixes) {
            report.matches.push({
              file: path.relative(process.cwd(), currentPath),
              line: lineIndex + 1,
              original: fix.original,
              replacement: fix.replacement,
              type: rule.type,
              ...(fix.roleConflict
                ? { hint: 'role mismatch: replacement token serves a different role than this usage — not auto-fixed, confirm before replacing' }
                : {}),
            });
            report.totalMatches++;
          }
          if (options.fix) {
            // Right-to-left so earlier match offsets stay valid.
            for (const fix of [...fixes].reverse()) {
              if (fix.roleConflict) continue;
              spliceBoth(lineIndex, fix.at, fix.original.length, fix.replacement);
            }
          }
        });
      });

      // v2 pass 1: arbitrary hex -> nearest semantic token (Delta-E).
      if (options.suggest && suggestionTokens) {
        updatedMaskedLines.forEach((line, lineIndex) => {
          if (ignoredLineIndices.has(lineIndex)) return;
          const hexes = [...line.matchAll(ARBITRARY_HEX_PATTERN)];
          if (hexes.length === 0) return;
          const fixes: Array<{ at: number; length: number; replacement: string }> = [];
          const lineMatches: RefactorMatch[] = [];
          // Replace right-to-left so earlier match offsets stay valid.
          for (const match of hexes.reverse()) {
            const hex = match[0];
            const at = match.index ?? 0;
            if (FIXED_HEX_LITERALS.has(hex.toLowerCase())) continue;
            // Not a color: url(#gradient) / href="#anchor" references and
            // CSS id selectors (#decade { ... }) are not hardcoding.
            const before = line.slice(Math.max(0, at - 6), at).toLowerCase();
            if (before.endsWith('url(') || before.endsWith('href="') || before.endsWith("href='")) continue;
            // var() fallbacks, color-mix ingredients and HTML entities
            // are not hardcoded colors (see isNonColorHexContext), and a
            // hex named in copy/JSX prose is not a style (isProseHexContext).
            if (isNonColorHexContext(line, at, hex.length)) continue;
            if (isProseHexContext(line, at, hex.length)) continue;
            if (isDataStringContext(line, at, hex.length)) continue;
            if (/^\s*\{/.test(line.slice(at + hex.length))) continue;
            const suggestion = suggestNearestSemanticToken(
              hex,
              suggestionTokens,
              semanticColorRoleForContext(line.slice(0, at)),
            );
            if (!suggestion) continue;
            const fixable = suggestion.deltaE <= SUGGESTION_FIX_MAX_DELTA_E;
            lineMatches.push({
              file: path.relative(process.cwd(), currentPath),
              line: lineIndex + 1,
              original: hex,
              replacement: suggestion.replacement,
              type: 'color-suggestion',
              deltaE: suggestion.deltaE,
              tokenPath: suggestion.path,
              hint: fixable
                ? `nearest semantic token ${suggestion.path} (${suggestion.value}), Delta-E ${suggestion.deltaE}`
                : `nearest semantic token ${suggestion.path} (${suggestion.value}), Delta-E ${suggestion.deltaE} — too far to auto-fix, confirm before replacing`,
            });
            report.totalMatches++;
            if (options.fix && fixable) {
              fixes.push({ at, length: hex.length, replacement: suggestion.replacement });
            }
          }
          report.matches.push(...lineMatches.reverse());
          // hexes were walked right-to-left, so fixes already are too.
          for (const fix of fixes) {
            spliceBoth(lineIndex, fix.at, fix.length, fix.replacement);
          }
        });
      }

      // v2 pass 2: raw HTML tags -> @/components/ui migration hints.
      // Report-only: migrating a tag needs prop/label judgment, so --fix
      // never rewrites these.
      if (options.rawHtmlHints && ['.tsx', '.jsx', '.html', '.vue', '.svelte', '.astro'].includes(ext)) {
        // Match on the full path segments, not root-relative: the CLI
        // scans app/components/css/lib as separate roots, so a
        // root-relative check missed the exemption entirely and told
        // users to replace Input's own <input> with <Input>.
        const segments = currentPath.split(path.sep);
        const inUiDir = segments.some(
          (seg, i) => seg === 'components' && segments[i + 1] === 'ui',
        );
        if (!inUiDir) {
          // Sample/snippet strings display tags as text; only JSX counts.
          const codeOnlyLines = maskStringLiterals(updatedMaskedLines.join('\n')).split('\n');
          codeOnlyLines.forEach((line, lineIndex) => {
            if (ignoredLineIndices.has(lineIndex)) return;
            for (const match of line.matchAll(RAW_HTML_PATTERN)) {
              const tag = match[1];
              const hint = RAW_HTML_HINTS[tag];
              report.matches.push({
                file: path.relative(process.cwd(), currentPath),
                line: lineIndex + 1,
                original: `<${tag}>`,
                replacement: `<${hint.component}>`,
                type: 'raw-html',
                hint: `use <${hint.component}> from '@/components/ui' (npx atomsystem add ${hint.installId}); ${hint.note}`,
              });
              report.totalMatches++;
            }
          });
        }
      }

      modifiedContent = updatedLines.join('\n');

      if (options.fix && hasFileChanges && modifiedContent !== content) {
        let realFile: string | null = null;
        try {
          realFile = fs.realpathSync(currentPath);
        } catch { /* write below surfaces the error */ }
        if (
          realFile !== null &&
          realWriteRoot !== null &&
          realFile !== realWriteRoot &&
          !realFile.startsWith(`${realWriteRoot}${path.sep}`)
        ) {
          report.errors.push(
            `${path.relative(process.cwd(), currentPath) || currentPath}: resolves through a symlink to outside the project; not rewritten`,
          );
        } else {
          try {
            fs.writeFileSync(currentPath, modifiedContent, 'utf-8');
            report.fixedFiles++;
          } catch (err) {
            scanError(currentPath, err);
          }
        }
      }
    }
  }

  walk(rootDir);
  return report;
}
