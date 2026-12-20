import {
  isUnifiedTokensDocument,
  TokenReferenceResolver,
  UnifiedTokensDocument,
} from '../lib/tokens';

function resolveLegacyValue(rawVal: unknown, resolver: TokenReferenceResolver): string {
  if (typeof rawVal !== 'string') return String(rawVal ?? '');
  return resolver.resolveCssReference(rawVal);
}

/**
 * W3C DTCG Token JSON -> Zero-Runtime CSS Custom Properties 컴파일러.
 * 통합 `tokens/tokens.json` (palette -> theme -> components 3단 참조) 및 레거시 DTCG JSON 모두 지원합니다.
 */
export function compileTokensToCss(tokenJson: Record<string, any>): string {
  if (isUnifiedTokensDocument(tokenJson)) {
    return compileUnifiedTokensToCss(tokenJson);
  }

  const resolver = new TokenReferenceResolver(tokenJson as Partial<UnifiedTokensDocument>);
  const cssVars: string[] = [];

  function traverse(obj: any) {
    if (!obj || typeof obj !== 'object') return;

    if (obj.variable && typeof obj.$value === 'string') {
      cssVars.push(`  ${obj.variable}: ${resolveLegacyValue(obj.$value, resolver)};`);
    }

    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key === 'variable' || key === 'name') continue;
      if (key === 'components' || key === 'presets') continue;
      traverse(obj[key]);
    }
  }

  traverse(tokenJson);
  return `:root {\n${cssVars.join('\n')}\n}\n`;
}

// Universal semantic aliases (same set the studio engine emits). Component
// CSS references some directly (e.g. --atom-primary-light focus rings), so
// shipped token CSS must define them or those declarations drop as invalid.
const SEMANTIC_ALIASES: Array<[string, string]> = [
  ['--atom-primary', '--atom-color-primary'],
  ['--atom-primary-hover', '--atom-color-primary-hover'],
  ['--atom-primary-light', '--atom-color-primary-subtle'],
  ['--atom-secondary', '--atom-color-secondary'],
  ['--atom-secondary-hover', '--atom-color-secondary-hover'],
  ['--atom-secondary-light', '--atom-color-secondary-subtle'],
  ['--atom-success', '--atom-color-success'],
  ['--atom-success-hover', '--atom-color-success-hover'],
  ['--atom-success-light', '--atom-color-success-subtle'],
  ['--atom-destructive', '--atom-color-danger'],
  ['--atom-destructive-hover', '--atom-color-danger-hover'],
  ['--atom-destructive-light', '--atom-color-danger-subtle'],
  ['--atom-warning', '--atom-color-warning'],
  ['--atom-warning-hover', '--atom-color-warning-hover'],
  ['--atom-warning-light', '--atom-color-warning-subtle'],
  ['--atom-info', '--atom-color-info'],
  ['--atom-info-hover', '--atom-color-info-hover'],
  ['--atom-info-light', '--atom-color-info-subtle'],
  ['--atom-status-success', '--atom-color-success'],
  ['--atom-status-danger', '--atom-color-danger'],
  ['--atom-status-warning', '--atom-color-warning'],
  ['--atom-status-info', '--atom-color-info'],
  // Shorthand aliases documented in AGENTS.md and emitted by site code and
  // `refactor --fix` (bg-(--bg-tertiary), bg-[var(--bg-card)]). Presets
  // already define some with resolved values; appendSemanticAliases skips
  // aliases a block defines, and re-emits the rest wherever the canonical
  // token is overridden.
  ['--bg-primary', '--atom-bg-primary'],
  ['--bg-secondary', '--atom-bg-secondary'],
  ['--bg-tertiary', '--atom-bg-muted'],
  ['--bg-card', '--atom-bg-surface'],
  ['--text-primary', '--atom-text-primary'],
  ['--text-secondary', '--atom-text-secondary'],
  ['--text-muted', '--atom-text-muted'],
  ['--border-subtle', '--atom-border-subtle'],
  ['--border-strong', '--atom-border-strong'],
];

// Component token defaults documented in lib/data/componentTokens.ts.
// Component CSS consumes them with fallbacks (e.g. button padding), and the
// studio theme engine overrides them at runtime, but the shipped token CSS
// never defined them — a consumer copying the documented var(--atom-btn-px)
// got an invalid declaration. Defaults match the existing CSS fallbacks, so
// emitting them changes no rendering.
const COMPONENT_TOKEN_DEFAULTS: Array<[string, string]> = [
  ['--atom-btn-py', '0.55rem'],
  ['--atom-btn-px', '1rem'],
  ['--atom-btn-py-sm', '4px'],
  ['--atom-btn-px-sm', '10px'],
  ['--atom-btn-py-lg', '12px'],
  ['--atom-btn-px-lg', '24px'],
  ['--atom-overlay-backdrop', 'rgb(0 0 0 / 0.5)'],
];

function appendComponentTokenDefaults(vars: string[]): void {
  const defined = new Set(
    vars.map((line) => line.match(/^\s*(--[\w-]+)\s*:/)?.[1]).filter(Boolean)
  );
  for (const [variable, value] of COMPONENT_TOKEN_DEFAULTS) {
    if (!defined.has(variable)) {
      vars.push(`  ${variable}: ${value};`);
    }
  }
}

// Append alias declarations for every canonical token the block defines.
// A :root alias is inherited as its :root-computed value, so a theme block
// overriding a canonical token must re-declare its alias to take effect.
function appendSemanticAliases(vars: string[]): void {
  const defined = new Set(
    vars.map((line) => line.match(/^\s*(--[\w-]+)\s*:/)?.[1]).filter(Boolean)
  );
  for (const [alias, canonical] of SEMANTIC_ALIASES) {
    if (defined.has(canonical) && !defined.has(alias)) {
      vars.push(`  ${alias}: var(${canonical});`);
    }
  }
}

function buildPresetCssVars(
  preset: NonNullable<NonNullable<UnifiedTokensDocument['theme']>['presets']>[string],
  resolver: TokenReferenceResolver
): string[] {
  const vars: string[] = [];
  const t = preset.tokens || {};
  const resolve = (val?: string) => (val ? resolver.resolveCssReference(val) : '');

  const primary = resolve(t.primary?.$value || preset.brandColor);
  const primaryHover = resolve(t.primaryHover?.$value);
  const primaryLight = resolve(t.primaryLight?.$value);
  const bgPrimary = resolve(t.bgPrimary?.$value);
  const bgSecondary = resolve(t.bgSecondary?.$value);
  const secondary = resolve(t.secondary?.$value) || bgSecondary;
  const secondaryHover = resolve(t.secondaryHover?.$value) || resolve(t.borderStrong?.$value);
  const secondaryLight = resolve(t.secondaryLight?.$value) || bgSecondary;
  const textPrimary = resolve(t.textPrimary?.$value);
  const textSecondary = resolve(t.textSecondary?.$value);
  const textMuted = resolve(t.textMuted?.$value);
  const borderSubtle = resolve(t.borderSubtle?.$value);
  const borderStrong = resolve(t.borderStrong?.$value);
  const statusSuccess = resolve(t.statusSuccess?.$value);
  const statusDanger = resolve(t.statusDanger?.$value);
  const statusWarning = resolve(t.statusWarning?.$value);
  const radius = resolve(preset.borderRadius);

  if (primary) {
    vars.push(`  --atom-color-primary: ${primary};`);
    vars.push(`  --atom-primary: ${primary};`);
    vars.push(`  --accent-primary: ${primary};`);
  }
  if (primaryHover) {
    vars.push(`  --atom-color-primary-hover: ${primaryHover};`);
    vars.push(`  --accent-primary-hover: ${primaryHover};`);
  }
  if (primaryLight) vars.push(`  --atom-color-primary-subtle: ${primaryLight};`);
  if (secondary) vars.push(`  --atom-color-secondary: ${secondary};`);
  if (secondaryHover) vars.push(`  --atom-color-secondary-hover: ${secondaryHover};`);
  if (secondaryLight) vars.push(`  --atom-color-secondary-subtle: ${secondaryLight};`);
  if (bgPrimary) {
    vars.push(`  --atom-bg-primary: ${bgPrimary};`);
    vars.push(`  --bg-primary: ${bgPrimary};`);
  }
  if (bgSecondary) {
    vars.push(`  --atom-bg-secondary: ${bgSecondary};`);
    vars.push(`  --atom-bg-surface: ${bgSecondary};`);
    vars.push(`  --atom-bg-muted: ${bgSecondary};`);
    vars.push(`  --bg-secondary: ${bgSecondary};`);
  }
  if (textPrimary) {
    vars.push(`  --atom-text-primary: ${textPrimary};`);
    vars.push(`  --text-primary: ${textPrimary};`);
  }
  if (textSecondary) {
    vars.push(`  --atom-text-secondary: ${textSecondary};`);
    vars.push(`  --text-secondary: ${textSecondary};`);
  }
  if (textMuted) {
    vars.push(`  --atom-text-muted: ${textMuted};`);
    vars.push(`  --text-muted: ${textMuted};`);
  }
  if (borderSubtle) {
    vars.push(`  --atom-border-subtle: ${borderSubtle};`);
    vars.push(`  --border-subtle: ${borderSubtle};`);
  }
  if (borderStrong) {
    vars.push(`  --atom-border-strong: ${borderStrong};`);
    vars.push(`  --border-strong: ${borderStrong};`);
  }
  // Every semantic color needs its full set in every theme (incl. dark):
  // base + hover + subtle, and the danger alias of destructive. Hover/subtle
  // derive from the status color via color-mix so no raw values appear.
  const statusVars: Array<[string, string]> = [
    ['success', statusSuccess],
    ['warning', statusWarning],
  ];
  for (const [name, value] of statusVars) {
    if (!value) continue;
    vars.push(`  --atom-color-${name}: ${value};`);
    vars.push(`  --atom-color-${name}-hover: color-mix(in srgb, ${value} 85%, black);`);
    vars.push(`  --atom-color-${name}-subtle: color-mix(in srgb, ${value} 12%, transparent);`);
  }
  if (statusDanger) {
    vars.push(`  --atom-color-destructive: ${statusDanger};`);
    vars.push(`  --atom-color-danger: ${statusDanger};`);
    vars.push(`  --atom-color-danger-hover: color-mix(in srgb, ${statusDanger} 85%, black);`);
    vars.push(`  --atom-color-danger-subtle: color-mix(in srgb, ${statusDanger} 12%, transparent);`);
  }
  if (radius) vars.push(`  --radius: ${radius};`);
  appendSemanticAliases(vars);
  if (preset.mode) vars.push(`  color-scheme: ${preset.mode};`);

  return vars;
}

function mapComponentPropToSemanticVar(compId: string, propKey: string, cssVal: string): string {
  if (!cssVal) return cssVal;

  if (propKey === 'background' || propKey === 'activeBackground') {
    if (cssVal === 'var(--atom-palette-white)') {
      return compId === 'card' ? 'var(--atom-bg-surface)' : 'var(--atom-bg-primary)';
    }
    if (cssVal === 'var(--atom-palette-gray-50)' || cssVal === 'var(--atom-palette-gray-100)') {
      return 'var(--atom-bg-secondary)';
    }
  }

  if (propKey === 'borderColor') {
    if (cssVal === 'var(--atom-palette-gray-100)' || cssVal === 'var(--atom-palette-gray-200)') {
      return 'var(--atom-border-subtle)';
    }
    if (cssVal === 'var(--atom-palette-gray-300)') {
      return 'var(--atom-border-strong)';
    }
  }

  if (propKey === 'textColor' || propKey === 'activeText' || propKey === 'inactiveText') {
    if (cssVal === 'var(--atom-palette-gray-900)') return 'var(--atom-text-primary)';
    if (cssVal === 'var(--atom-palette-gray-700)') return 'var(--atom-text-secondary)';
    if (cssVal === 'var(--atom-palette-gray-500)') return 'var(--atom-text-muted)';
  }

  return cssVal;
}

function compileUnifiedTokensToCss(doc: UnifiedTokensDocument): string {
  const resolver = new TokenReferenceResolver(doc);
  const cdnUrls = new Set<string>();
  const paletteVars: string[] = [];
  const semanticVars: string[] = [];
  const componentBlocks: string[] = [];
  const themePresetBlocks: string[] = [];

  // 1. Collect Webfont CDNs + Palette CSS Variables
  const emittedPaletteVars = new Set<string>();
  // Composite typography tokens (palette.typography.scale) carry an object
  // $value; emit them as CSS font shorthand so the documented
  // `font: var(--atom-font-body-1)` actually resolves. Literal fields may
  // carry a human label ("28px (1.75rem)", "800 (ExtraBold)") — keep only
  // the leading CSS token. Aliases resolve to var(--atom-*) so studio edits
  // to size/weight tokens flow through.
  function typographyShorthand(value: Record<string, unknown>): string | null {
    const field = (raw: unknown): string => {
      if (typeof raw !== 'string' || !raw.trim()) return '';
      const resolved = resolver.resolveCssReference(raw.trim());
      return resolved.startsWith('var(') ? resolved : resolved.split(/\s+/)[0];
    };
    const size = field(value.fontSize);
    if (!size) return null;
    const weight = field(value.fontWeight);
    const lineHeight = field(value.lineHeight);
    const family = field(value.fontFamily) || 'var(--atom-font-sans)';
    const sizePart = lineHeight ? `${size}/${lineHeight}` : size;
    return [weight, sizePart, family].filter(Boolean).join(' ');
  }

  function collectPalette(obj: any) {
    if (!obj || typeof obj !== 'object') return;
    if (typeof obj.cdnUrl === 'string' && obj.cdnUrl.trim()) {
      cdnUrls.add(obj.cdnUrl.trim());
    }
    if (typeof obj.variable === 'string' && typeof obj.$value === 'string') {
      if (obj.variable === '--atom-font-sans' && obj.$value.includes('Spoqa Han Sans Neo') && !obj.cdnUrl) {
        cdnUrls.add('https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css');
      }
      paletteVars.push(`  ${obj.variable}: ${obj.$value};`);
      emittedPaletteVars.add(obj.variable);
      return;
    }
    if (typeof obj.variable === 'string' && obj.$value && typeof obj.$value === 'object') {
      // A composite token sharing a variable name with an already-emitted
      // scalar (as scale.mono once did with --atom-font-mono) must not
      // overwrite it with shorthand; the first emission wins.
      if (!emittedPaletteVars.has(obj.variable)) {
        const shorthand = typographyShorthand(obj.$value);
        if (shorthand) {
          paletteVars.push(`  ${obj.variable}: ${shorthand};`);
          emittedPaletteVars.add(obj.variable);
        }
      }
      return;
    }
    for (const [key, child] of Object.entries(obj)) {
      if (key.startsWith('$')) continue;
      if (child && typeof child === 'object') {
        collectPalette(child);
      }
    }
  }

  collectPalette(doc.palette);

  // 2. Collect Theme Semantic Variables (resolving {palette.*} aliases to `var(--atom-*)`)
  function collectSemantic(obj: any) {
    if (!obj || typeof obj !== 'object') return;
    if (typeof obj.variable === 'string' && typeof obj.$value === 'string') {
      const cssVal = resolver.resolveCssReference(obj.$value);
      semanticVars.push(`  ${obj.variable}: ${cssVal};`);
    }
    for (const [key, child] of Object.entries(obj)) {
      if (key.startsWith('$') || key === 'variable' || key === 'name') continue;
      if (child && typeof child === 'object') {
        collectSemantic(child);
      }
    }
  }

  collectSemantic(doc.theme?.semantic);
  appendSemanticAliases(semanticVars);
  appendComponentTokenDefaults(semanticVars);

  const presets = doc.theme?.presets || {};
  const activePresetId = doc.theme?.activeThemeId;
  const activePreset = activePresetId ? presets[activePresetId] : undefined;
  const activePresetVars = activePreset ? buildPresetCssVars(activePreset, resolver) : [];

  for (const [presetId, preset] of Object.entries(presets)) {
    const presetVars = buildPresetCssVars(preset, resolver);
    if (presetVars.length > 0) {
      themePresetBlocks.push(`[data-atom-theme="${presetId}"] {\n${presetVars.join('\n')}\n}`);
    }
  }

  // 3. Emit Scoped Component Variable Bindings (resolving `{theme.*}` / `{palette.*}` -> `var(--atom-*)`)
  for (const [compId, comp] of Object.entries(doc.components || {})) {
    for (const [varId, vNode] of Object.entries(comp.variables || {})) {
      const lines: string[] = [];
      for (const [propKey, binding] of Object.entries(vNode.tokens || {})) {
        const rawCssVal = resolver.resolveCssReference(binding.$value);
        const cssVal = mapComponentPropToSemanticVar(compId, propKey, rawCssVal);
        if (cssVal) {
          lines.push(`  --atom-${compId}-${varId}-${propKey}: ${cssVal};`);
        }
      }
      if (lines.length > 0) {
        componentBlocks.push(
          `[data-component="${compId}"][data-variable="${varId}"],\n.atom-${compId}--${varId} {\n${lines.join('\n')}\n}`
        );
      }
    }
  }

  const imports = Array.from(cdnUrls)
    .map((u) => `@import url("${u}");`)
    .join('\n');

  const parts: string[] = [];
  if (imports) parts.push(imports);
  const activeThemeComment = activePresetId ? `\n\n  /* Active Theme Preset (${activePresetId}) */\n${activePresetVars.join('\n')}` : '';

  parts.push(
    `:root {\n  /* Palette Primitives */\n${paletteVars.join('\n')}\n\n  /* Theme Semantics */\n${semanticVars.join('\n')}\n  --accent-primary: var(--atom-color-primary);\n  --accent-primary-hover: var(--atom-color-primary-hover);\n  --font-sans: var(--atom-font-sans);\n  --font-mono: var(--atom-font-mono);\n  --radius: var(--atom-radius-md);\n  --radius-none: var(--atom-radius-none);\n  --radius-xs: var(--atom-radius-xs);\n  --radius-sm: var(--atom-radius-sm);\n  --radius-md: var(--atom-radius-md);\n  --radius-lg: var(--atom-radius-lg);\n  --radius-xl: var(--atom-radius-xl);\n  --radius-2xl: var(--atom-radius-2xl);\n  --radius-full: var(--atom-radius-full);\n  --space-1: var(--atom-space-1);\n  --space-2: var(--atom-space-2);\n  --space-3: var(--atom-space-3);\n  --space-4: var(--atom-space-4);\n  --space-5: var(--atom-space-5);\n  --space-6: var(--atom-space-6);\n  --space-8: var(--atom-space-8);\n  --space-10: var(--atom-space-10);\n  --space-12: var(--atom-space-12);\n  --space-16: var(--atom-space-16);${activeThemeComment}\n}`
  );
  if (themePresetBlocks.length > 0) {
    parts.push(`/* Theme Presets (data-atom-theme) */\n${themePresetBlocks.join('\n\n')}`);
  }
  if (componentBlocks.length > 0) {
    parts.push(`/* Component Scoped Variables */\n${componentBlocks.join('\n\n')}`);
  }

  return `${parts.join('\n\n')}\n`;
}
