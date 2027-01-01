import {
  isUnifiedTokensDocument,
  TokenReferenceResolver,
  UnifiedTokensDocument,
} from '../lib/tokens';
import {
  assertCssIdent,
  assertCssVariableName,
  assertSafeCdnUrl,
  assertSafeCssValue,
} from '../lib/services/cssValueSafety';
import { ON_PRIMARY_DARK, ON_PRIMARY_LIGHT, accessibleAccentText, accessibleTextColor, accentTextBackgrounds, contrastRatio, parseCssColor, pickOnPrimaryColor } from '../lib/services/tokenContrast';
import { findInvalidTokenValues, formatInvalidTokenValueLines } from '../lib/services/tokenValueAudit';
import { findDuplicateTokenVariables, findInvalidTokenVariables, formatDuplicateTokenVariableLines, formatInvalidTokenVariableLines } from '../lib/services/tokenVariableAudit';
import { findUnknownActiveTheme, findUnresolvedTokenReferences, formatUnknownActiveThemeLine, formatUnresolvedTokenReferenceLines } from '../lib/services/tokenReferenceAudit';

// Every interpolated string is validated by the shared CSS safety
// helpers (also used by the studio CSS export) before emission.
const PRESET_ID = /^[A-Za-z0-9._-]+$/;

function cssDeclaration(variable: string, value: string, context?: string): string {
  if (variable !== 'color-scheme') assertCssVariableName(variable);
  assertSafeCssValue(value, context ?? variable);
  return `  ${variable}: ${value};`;
}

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
    // A value of the wrong kind (color = "12px", spacing = "#ff0000")
    // compiles to CSS that silently drops at render time; refuse here
    // so build:tokens, studio save, and theme apply all stop before
    // writing anything.
    const invalid = findInvalidTokenValues(tokenJson);
    if (invalid.length > 0) {
      throw new Error(
        `토큰 타입과 맞지 않는 값 ${invalid.length}건 — 컴파일하지 않았습니다:\n` +
        formatInvalidTokenValueLines(invalid).map((line) => `  - ${line}`).join('\n') +
        '\n  tokens/tokens.json의 값을 고친 뒤 다시 실행하세요.'
      );
    }
    // A leaf with a missing/malformed `variable` compiles to CSS
    // without that token (or not at all); refuse before writing.
    const invalidVariables = findInvalidTokenVariables(tokenJson);
    if (invalidVariables.length > 0) {
      throw new Error(
        `CSS 변수가 없거나 잘못된 토큰 ${invalidVariables.length}건 — 컴파일하지 않았습니다:\n` +
        formatInvalidTokenVariableLines(invalidVariables).map((line) => `  - ${line}`).join('\n') +
        '\n  tokens/tokens.json에서 variable을 고친 뒤 다시 실행하세요.'
      );
    }
    // Two leaves declaring the same CSS variable compile to two :root
    // declarations and the later silently wins; refuse before writing.
    const duplicates = findDuplicateTokenVariables(tokenJson);
    if (duplicates.length > 0) {
      throw new Error(
        `중복 선언된 CSS 변수 ${duplicates.length}건 — 컴파일하지 않았습니다:\n` +
        formatDuplicateTokenVariableLines(duplicates).map((line) => `  - ${line}`).join('\n') +
        '\n  tokens/tokens.json에서 변수명을 고친 뒤 다시 실행하세요.'
      );
    }
    // An activeThemeId naming no preset compiles without the active
    // theme, silently reverting :root to the semantic base; refuse
    // before writing.
    const unknownActiveTheme = findUnknownActiveTheme(tokenJson);
    if (unknownActiveTheme) {
      throw new Error(
        `활성 테마를 찾을 수 없습니다 — 컴파일하지 않았습니다:\n  - ${formatUnknownActiveThemeLine(unknownActiveTheme)}\n` +
        '  tokens/tokens.json에서 theme.activeThemeId를 고친 뒤 다시 실행하세요.'
      );
    }
    // A dangling or cyclic reference compiles to a declaration that is
    // invalid at computed-value time (var(--atom-color-primary) on
    // --atom-color-primary itself, a typo'd --atom-* name): the build
    // reported success and the color silently dropped at render.
    // `check` already fails these; refuse here too so build:tokens,
    // studio save, and theme apply stop before writing broken CSS.
    const unresolved = findUnresolvedTokenReferences(tokenJson);
    if (unresolved.length > 0) {
      throw new Error(
        `해결되지 않는 토큰 참조 ${unresolved.length}건 — 컴파일하지 않았습니다:\n` +
        formatUnresolvedTokenReferenceLines(unresolved).map((line) => `  - ${line}`).join('\n') +
        '\n  tokens/tokens.json의 참조를 고친 뒤 다시 실행하세요.'
      );
    }
    return compileUnifiedTokensToCss(tokenJson);
  }

  const resolver = new TokenReferenceResolver(tokenJson as Partial<UnifiedTokensDocument>);
  const cssVars: string[] = [];

  function traverse(obj: any) {
    if (!obj || typeof obj !== 'object') return;

    if (obj.variable && typeof obj.$value === 'string') {
      cssVars.push(cssDeclaration(obj.variable, resolveLegacyValue(obj.$value, resolver)));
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
      vars.push(cssDeclaration(variable, value));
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
      vars.push(cssDeclaration(alias, `var(${canonical})`));
    }
  }
}

function buildPresetCssVars(
  preset: NonNullable<NonNullable<UnifiedTokensDocument['theme']>['presets']>[string],
  resolver: TokenReferenceResolver,
  baseInfoCss?: string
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
    vars.push(cssDeclaration('--atom-color-primary', primary, 'preset brand/primary token'));
    vars.push(cssDeclaration('--atom-primary', primary));
    vars.push(cssDeclaration('--accent-primary', primary));
    // On-primary text must follow the preset's primary fill: light brand
    // primaries (yellow/white/blue.400) with the base white on-primary
    // rendered unreadable filled-button labels.
    const primaryHex = parseCssColor(primary)
      ? primary
      : resolver.getNode(primary.match(/^var\((--[\w-]+)\)$/)?.[1] ?? '')?.$value;
    if (primaryHex && parseCssColor(primaryHex)) {
      const pickedOnPrimary = pickOnPrimaryColor(primaryHex);
      const onPrimary = pickedOnPrimary === ON_PRIMARY_DARK
        ? 'var(--atom-palette-gray-900)'
        : pickedOnPrimary === ON_PRIMARY_LIGHT
          ? 'var(--atom-palette-white)'
          : pickedOnPrimary;
      vars.push(cssDeclaration('--atom-text-on-primary', onPrimary));
    }
  }
  // Status fills need their own foreground: reusing the primary-derived
  // on-primary put dark text on deep status fills in light-brand presets
  // and white text on bright status fills (e.g. warning #f59e0b, 2.15:1)
  // in dark-brand presets — 142 of 246 preset/status pairs below AA.
  const emitOnFill = (varName: string, fill: string) => {
    if (!fill) return;
    const hex = parseCssColor(fill)
      ? fill
      : resolver.getNode(fill.match(/^var\((--[\w-]+)\)$/)?.[1] ?? '')?.$value;
    if (!hex || !parseCssColor(hex)) return;
    const pickedOnFill = pickOnPrimaryColor(hex);
    const onFill = pickedOnFill === ON_PRIMARY_DARK
      ? 'var(--atom-palette-gray-900)'
      : pickedOnFill === ON_PRIMARY_LIGHT
        ? 'var(--atom-palette-white)'
        : pickedOnFill;
    vars.push(cssDeclaration(varName, onFill));
  };
  emitOnFill('--atom-text-on-success', statusSuccess);
  emitOnFill('--atom-text-on-danger', statusDanger);
  emitOnFill('--atom-text-on-warning', statusWarning);
  // Accent-as-text: ghost/outline/soft/link buttons, subtle badges, field
  // errors and the stepper dot render the accent itself as text. Light
  // brand primaries (wise lime 1.22:1, binance yellow, hashicorp white
  // 1.0:1) and bright status colors vanished on the preset background.
  // Emit an AA-adjusted variant per accent; fills keep the brand color.
  const hexOf = (css: string) => {
    if (!css) return '';
    if (parseCssColor(css)) return css;
    const node = resolver.getNode(css.match(/^var\((--[\w-]+)\)$/)?.[1] ?? '');
    return node?.$value && parseCssColor(node.$value) ? node.$value : '';
  };
  const surfaces = [hexOf(bgPrimary), hexOf(bgSecondary)].filter(Boolean);
  const emitAccentText = (varName: string, fillCss: string) => {
    const hex = hexOf(fillCss);
    if (!hex || !surfaces.length) return;
    vars.push(cssDeclaration(varName, accessibleAccentText(hex, accentTextBackgrounds(hex, surfaces))));
  };
  emitAccentText('--atom-text-primary-accent', primary);
  emitAccentText('--atom-text-success-accent', statusSuccess);
  emitAccentText('--atom-text-danger-accent', statusDanger);
  emitAccentText('--atom-text-warning-accent', statusWarning);
  // Presets carry no info color; the base info fill stays, so its accent
  // text still needs adjusting against dark preset backgrounds.
  if (baseInfoCss) emitAccentText('--atom-text-info-accent', baseInfoCss);
  if (primaryHover) {
    vars.push(cssDeclaration('--atom-color-primary-hover', primaryHover));
    vars.push(cssDeclaration('--accent-primary-hover', primaryHover));
  }
  if (primaryLight) vars.push(cssDeclaration('--atom-color-primary-subtle', primaryLight));
  if (secondary) vars.push(cssDeclaration('--atom-color-secondary', secondary));
  if (secondaryHover) vars.push(cssDeclaration('--atom-color-secondary-hover', secondaryHover));
  if (secondaryLight) vars.push(cssDeclaration('--atom-color-secondary-subtle', secondaryLight));
  if (bgPrimary) {
    vars.push(cssDeclaration('--atom-bg-primary', bgPrimary));
    vars.push(cssDeclaration('--bg-primary', bgPrimary));
    // Inverse surfaces paint background var(--atom-text-primary) with
    // color var(--atom-text-inverse) (landing CTA heading/text
    // tone="inverse"). The base inverse is white and presets never
    // overrode it, so dark presets (near-white textPrimary) rendered
    // the CTA white-on-white. Inverse is the preset background: the
    // color opposite textPrimary in every preset.
    vars.push(cssDeclaration('--atom-text-inverse', bgPrimary));
  }
  if (bgSecondary) {
    vars.push(cssDeclaration('--atom-bg-secondary', bgSecondary));
    vars.push(cssDeclaration('--atom-bg-surface', bgSecondary));
    vars.push(cssDeclaration('--atom-bg-muted', bgSecondary));
    vars.push(cssDeclaration('--bg-secondary', bgSecondary));
  }
  // Text roles render normal-size copy (xs helper text, sm empty
  // states), but most presets put textMuted below AA on their own
  // background (dark-cyber gray-500 on gray-900 = 3.75:1) and
  // `theme --set` still reported success. Emit the AA-adjusted variant
  // when the preset value fails; readable values keep their token
  // reference untouched.
  const readableText = (css: string) => {
    const hex = hexOf(css);
    if (!hex || !surfaces.length) return css;
    if (Math.min(...surfaces.map((bg) => contrastRatio(hex, bg))) >= 4.5) return css;
    return accessibleTextColor(hex, surfaces);
  };
  if (textPrimary) {
    const value = readableText(textPrimary);
    vars.push(cssDeclaration('--atom-text-primary', value));
    vars.push(cssDeclaration('--text-primary', value));
  }
  if (textSecondary) {
    const value = readableText(textSecondary);
    vars.push(cssDeclaration('--atom-text-secondary', value));
    vars.push(cssDeclaration('--text-secondary', value));
  }
  if (textMuted) {
    const value = readableText(textMuted);
    vars.push(cssDeclaration('--atom-text-muted', value));
    vars.push(cssDeclaration('--text-muted', value));
  }
  if (borderSubtle) {
    vars.push(cssDeclaration('--atom-border-subtle', borderSubtle));
    vars.push(cssDeclaration('--border-subtle', borderSubtle));
  }
  if (borderStrong) {
    vars.push(cssDeclaration('--atom-border-strong', borderStrong));
    vars.push(cssDeclaration('--border-strong', borderStrong));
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
    vars.push(cssDeclaration(`--atom-color-${name}`, value));
    vars.push(cssDeclaration(`--atom-color-${name}-hover`, `color-mix(in srgb, ${value} 85%, black)`));
    vars.push(cssDeclaration(`--atom-color-${name}-subtle`, `color-mix(in srgb, ${value} 12%, transparent)`));
  }
  if (statusDanger) {
    vars.push(cssDeclaration('--atom-color-destructive', statusDanger));
    vars.push(cssDeclaration('--atom-color-danger', statusDanger));
    vars.push(cssDeclaration('--atom-color-danger-hover', `color-mix(in srgb, ${statusDanger} 85%, black)`));
    vars.push(cssDeclaration('--atom-color-danger-subtle', `color-mix(in srgb, ${statusDanger} 12%, transparent)`));
  }
  // Info is the one status color presets do not carry, so its subtle
  // was never emitted and the base blue-50 stayed under the accent text
  // adjusted for a 12% tint: dark presets rendered Alert info at
  // 2.33–3.70:1. Emit the same tint from the base info fill.
  if (baseInfoCss) {
    vars.push(cssDeclaration('--atom-color-info-subtle', `color-mix(in srgb, ${baseInfoCss} 12%, transparent)`));
  }
  if (radius) {
    vars.push(cssDeclaration('--radius', radius));
    // Installed components read var(--atom-radius-md), not the bare
    // --radius alias: overriding only --radius left the prototype at
    // the base 8px while the Figma variables export reported the
    // preset radius for --atom-radius-md. A borderRadius aliasing
    // palette.radius.md resolves to var(--atom-radius-md) itself, so
    // emit the resolved literal instead of a self-reference (invalid
    // at computed-value time; it would unset every component radius).
    const radiusMd = radius === 'var(--atom-radius-md)'
      ? resolver.resolveValue(preset.borderRadius)
      : radius;
    if (radiusMd) vars.push(cssDeclaration('--atom-radius-md', radiusMd, 'preset borderRadius'));
  }
  // Preset fontFamily (74 of 82 presets) never reached the compiled
  // CSS: theme --set reported success while the prototype stayed on
  // the base sans. Emit both names — --font-sans is declared once in
  // :root as var(--atom-font-sans), so a scoped preset block must
  // redeclare it for the subtree to see the preset font.
  const fontFamily = resolve(preset.fontFamily);
  if (fontFamily) {
    const font = fontFamily === 'var(--atom-font-sans)'
      ? resolver.resolveValue(preset.fontFamily as string)
      : fontFamily;
    if (font) {
      vars.push(cssDeclaration('--atom-font-sans', font, 'preset fontFamily'));
      vars.push(cssDeclaration('--font-sans', font));
    }
  }
  appendSemanticAliases(vars);
  if (preset.mode) vars.push(cssDeclaration('color-scheme', preset.mode, 'preset mode'));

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
    // Neutral active/track surfaces (bottom-nav default active tab,
    // progress/skeleton tracks) must follow the theme: a fixed
    // gray-200 stays near-white in dark presets while the paired
    // active text flips near-white too (1.18:1, unreadable).
    if (cssVal === 'var(--atom-palette-gray-200)') {
      return 'var(--atom-border-subtle)';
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
    // gray-600 inactive nav text on a dark preset background is
    // 2.36:1; the secondary text role flips with the theme.
    if (cssVal === 'var(--atom-palette-gray-700)' || cssVal === 'var(--atom-palette-gray-600)') return 'var(--atom-text-secondary)';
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
      // Drop only a trailing parenthesized human label ("28px
      // (1.75rem)", "800 (ExtraBold)"); a literal family stack or a
      // calc() size contains spaces and must survive whole.
      const label = resolved.match(/^([^\s(]+)\s+\([^)]*\)$/);
      return label ? label[1] : resolved;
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
      paletteVars.push(cssDeclaration(obj.variable, obj.$value));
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
          paletteVars.push(cssDeclaration(obj.variable, shorthand));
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
      semanticVars.push(cssDeclaration(obj.variable, cssVal));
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
  const baseInfoCss = resolver.resolveCssReference(
    (doc.theme?.semantic as Record<string, any> | undefined)?.info?.$value ?? ''
  );
  const activePresetVars = activePreset ? buildPresetCssVars(activePreset, resolver, baseInfoCss) : [];

  for (const [presetId, preset] of Object.entries(presets)) {
    const presetVars = buildPresetCssVars(preset, resolver, baseInfoCss);
    if (presetVars.length > 0) {
      assertCssIdent(presetId, 'theme preset id', PRESET_ID);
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
          assertCssIdent(compId, 'component id'); assertCssIdent(varId, 'component variable id'); assertCssIdent(propKey, 'component token prop');
          lines.push(cssDeclaration(`--atom-${compId}-${varId}-${propKey}`, cssVal));
        }
      }
      if (lines.length > 0) {
        componentBlocks.push(
          `[data-component="${compId}"][data-variable="${varId}"],\n.atom-${compId}--${varId} {\n${lines.join('\n')}\n}`
        );
      }
    }
  }

  for (const u of cdnUrls) assertSafeCdnUrl(u);
  const imports = Array.from(cdnUrls)
    .map((u) => `@import url("${u}");`)
    .join('\n');

  const parts: string[] = [];
  if (imports) parts.push(imports);
  if (activePresetId) assertCssIdent(activePresetId, 'active theme preset id', PRESET_ID);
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
