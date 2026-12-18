import fs from 'fs';
import path from 'path';

export interface RefactorMatch {
  file: string;
  line: number;
  original: string;
  replacement: string;
  type: 'color' | 'spacing' | 'radius' | 'tailwind-color' | 'color-suggestion' | 'raw-html';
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
}

// 1. Semantic Token Replacement Rules Dictionary
export const TOKEN_REPLACEMENTS: Array<{
  pattern: RegExp;
  replacement: string | ((substring: string, ...args: any[]) => string);
  type: 'color' | 'spacing' | 'radius' | 'tailwind-color';
}> = [
  // A. Arbitrary Hex Colors in styles/classes
  {
    pattern: /#3182f6\b/gi,
    replacement: 'var(--accent-primary)',
    type: 'color',
  },
  {
    pattern: /#1b64da\b/gi,
    replacement: 'var(--accent-primary-hover)',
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
    replacement: 'var(--accent-primary-hover)',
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

  // C. Arbitrary Inline Spacing
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[4px\]/g,
    replacement: '$1-(--space-1)',
    type: 'spacing',
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[8px\]/g,
    replacement: '$1-(--space-2)',
    type: 'spacing',
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[12px\]/g,
    replacement: '$1-(--space-3)',
    type: 'spacing',
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[16px\]/g,
    replacement: '$1-(--space-4)',
    type: 'spacing',
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[24px\]/g,
    replacement: '$1-(--space-6)',
    type: 'spacing',
  },
  {
    pattern: /\b([p|m|px|py|pl|pr|pt|pb])-\[32px\]/g,
    replacement: '$1-(--space-8)',
    type: 'spacing',
  },
  {
    pattern: /\bgap-\[8px\]/g,
    replacement: 'gap-(--space-2)',
    type: 'spacing',
  },
  {
    pattern: /\bgap-\[12px\]/g,
    replacement: 'gap-(--space-3)',
    type: 'spacing',
  },
  {
    pattern: /\bgap-\[16px\]/g,
    replacement: 'gap-(--space-4)',
    type: 'spacing',
  },

  // D. Arbitrary Inline Radius
  {
    pattern: /\brounded-\[4px\]/g,
    replacement: 'rounded-(--radius-sm)',
    type: 'radius',
  },
  {
    pattern: /\brounded-\[6px\]/g,
    replacement: 'rounded-(--radius)',
    type: 'radius',
  },
  {
    pattern: /\brounded-\[8px\]/g,
    replacement: 'rounded-(--radius-lg)',
    type: 'radius',
  },
  {
    pattern: /\brounded-\[12px\]/g,
    replacement: 'rounded-(--radius-xl)',
    type: 'radius',
  },
  {
    pattern: /\brounded-\[16px\]/g,
    replacement: 'rounded-(--radius-2xl)',
    type: 'radius',
  },
  {
    pattern: /\brounded-\[9999px\]/g,
    replacement: 'rounded-(--radius-full)',
    type: 'radius',
  },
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

/**
 * Semantic color tokens from a parsed tokens.json, values resolved through
 * the palette. Unknown/custom semantic paths are skipped: only variables
 * the compiled CSS actually emits may be recommended.
 */
export function semanticColorTokens(tokensDoc: unknown): SemanticColorToken[] {
  if (!isRecord(tokensDoc) || !isRecord(tokensDoc.theme) || !isRecord(tokensDoc.theme.semantic)) {
    return [];
  }
  const semantic = tokensDoc.theme.semantic;
  const tokens: SemanticColorToken[] = [];
  for (const [relPath, cssVar] of SEMANTIC_CSS_VARS) {
    let node: unknown = semantic;
    for (const part of relPath.split('.')) {
      node = isRecord(node) ? node[part] : undefined;
    }
    if (!isRecord(node)) continue;
    const value = resolveTokenValue(tokensDoc, node.$value);
    if (value && parseHexColor(value)) {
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

/** Nearest semantic token for an arbitrary hex, by Delta-E. */
export function suggestNearestSemanticToken(
  hex: string,
  tokensDoc: unknown,
): SemanticTokenSuggestion | null {
  if (!parseHexColor(hex)) return null;
  let best: SemanticTokenSuggestion | null = null;
  let bestDistance = Infinity;
  for (const token of semanticColorTokens(tokensDoc)) {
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
  '#3182f6', '#1b64da', '#111111', '#666666', '#eaeaea', '#d4d4d8', '#f9f9fb',
]);

const SCAN_EXTENSIONS = new Set(['.tsx', '.jsx', '.ts', '.js', '.css', '.html']);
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
  'PaletteScaleGeneratorModal.tsx',
]);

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
}

export function scanAndRefactorDirectory(
  rootDir: string,
  options: RefactorScanOptions = {}
): RefactorReport {
  let suggestionTokens: unknown = options.tokensDoc;
  if (options.suggest && suggestionTokens === undefined) {
    try {
      const tokensPath = options.tokensPath ?? path.join(process.cwd(), 'tokens', 'tokens.json');
      suggestionTokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    } catch {
      suggestionTokens = null;
    }
  }
  const report: RefactorReport = {
    scannedFiles: 0,
    totalMatches: 0,
    fixedFiles: 0,
    matches: [],
  };

  function walk(currentPath: string) {
    const stats = fs.statSync(currentPath);
    if (stats.isDirectory()) {
      const dirName = path.basename(currentPath);
      if (IGNORE_DIRS.has(dirName)) return;
      const entries = fs.readdirSync(currentPath);
      for (const entry of entries) {
        walk(path.join(currentPath, entry));
      }
    } else if (stats.isFile()) {
      const fileName = path.basename(currentPath);
      if (IGNORE_FILES.has(fileName)) return;

      const ext = path.extname(currentPath);
      if (!SCAN_EXTENSIONS.has(ext)) return;

      report.scannedFiles++;
      const content = fs.readFileSync(currentPath, 'utf-8');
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

      TOKEN_REPLACEMENTS.forEach((rule) => {
        updatedLines.forEach((line, lineIndex) => {
          if (ignoredLineIndices.has(lineIndex)) return;

          if (rule.pattern.test(line)) {
            // Reset regex lastIndex if global
            rule.pattern.lastIndex = 0;
            const matchResult = line.match(rule.pattern);
            if (matchResult) {
              matchResult.forEach((matchedStr) => {
                const replacementStr =
                  typeof rule.replacement === 'function'
                    ? (rule.replacement as any)(matchedStr)
                    : rule.replacement;

                report.matches.push({
                  file: path.relative(process.cwd(), currentPath),
                  line: lineIndex + 1,
                  original: matchedStr,
                  replacement: replacementStr,
                  type: rule.type,
                });
                report.totalMatches++;
              });
            }

            if (options.fix) {
              rule.pattern.lastIndex = 0;
              const replaced = line.replace(rule.pattern, rule.replacement as any);
              if (replaced !== line) {
                updatedLines[lineIndex] = replaced;
                hasFileChanges = true;
              }
            }
          }
        });
      });

      // v2 pass 1: arbitrary hex -> nearest semantic token (Delta-E).
      if (options.suggest && suggestionTokens) {
        updatedLines.forEach((line, lineIndex) => {
          if (ignoredLineIndices.has(lineIndex)) return;
          const hexes = [...line.matchAll(ARBITRARY_HEX_PATTERN)];
          if (hexes.length === 0) return;
          let nextLine = line;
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
            if (/^\s*\{/.test(line.slice(at + hex.length))) continue;
            const suggestion = suggestNearestSemanticToken(hex, suggestionTokens);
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
              nextLine = nextLine.slice(0, at) + suggestion.replacement + nextLine.slice(at + hex.length);
            }
          }
          report.matches.push(...lineMatches.reverse());
          if (nextLine !== line) {
            updatedLines[lineIndex] = nextLine;
            hasFileChanges = true;
          }
        });
      }

      // v2 pass 2: raw HTML tags -> @/components/ui migration hints.
      // Report-only: migrating a tag needs prop/label judgment, so --fix
      // never rewrites these.
      if (options.rawHtmlHints && ['.tsx', '.jsx', '.html'].includes(ext)) {
        const relPath = path.relative(rootDir, currentPath).split(path.sep).join('/');
        const inUiDir = relPath === 'components/ui' || relPath.startsWith('components/ui/') ||
          relPath.includes('/components/ui/');
        if (!inUiDir) {
          updatedLines.forEach((line, lineIndex) => {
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
        fs.writeFileSync(currentPath, modifiedContent, 'utf-8');
        report.fixedFiles++;
      }
    }
  }

  walk(rootDir);
  return report;
}
