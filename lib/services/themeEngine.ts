import { ThemeConfig } from '@/lib/data/themeEditorDefaults';
import { accessibleAccentText, accessibleTextColor, accentTextBackgrounds, parseCssColor, pickOnPrimaryColor } from './tokenContrast';

/** Text roles render normal-size copy, but most presets put textMuted
 *  below AA on their own background (3.75:1 on dark-cyber). Live theme
 *  emission adjusts like preset compile; readable/non-hex values pass
 *  through unchanged. */
function readableTextColor(hex: string, bgPrimary: string, bgSecondary: string): string {
  return parseCssColor(hex)
    ? accessibleTextColor(hex.trim(), [bgPrimary, bgSecondary])
    : hex;
}

const STYLE_ELEMENT_ID = 'atom-theme-live-engine-style';

const FONT_IMPORT_MAP: Record<string, string> = {
  'Spoqa Han Sans Neo': '@import url("https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css");',
  Pretendard: '@import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css");',
  Inter: '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");',
  'Noto Sans KR': '@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap");',
  'JetBrains Mono': '@import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap");',
  Outfit: '@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap");',
  'Plus Jakarta Sans': '@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap");',
};

/**
 * Dynamically injects or updates a stylesheet <link> tag in document.head for a custom webfont CDN URL.
 */
export function injectWebfontLink(cdnUrl?: string, linkId: string = 'atom-custom-webfont-cdn'): void {
  if (typeof document === 'undefined') return;
  const trimmed = cdnUrl?.trim() || '';
  let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;

  if (!trimmed || !(trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('//'))) {
    if (linkEl) {
      linkEl.remove();
    }
    return;
  }

  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.id = linkId;
    linkEl.rel = 'stylesheet';
    linkEl.type = 'text/css';
    document.head.appendChild(linkEl);
  }
  if (linkEl.href !== trimmed) {
    linkEl.href = trimmed;
  }
}

/**
 * ThemeConfig를 받아 전역에 적용될 동적 CSS 문자열을 생성합니다.
 */
export function generateThemeCSS(theme: ThemeConfig): string {
  const { color, typography, borderRadius } = theme;
  const hasCustomPrimary =
    !!color.primary &&
    !color.primary.includes('var(--accent-primary)') &&
    !color.primary.includes('var(--atom-color-primary)');
  const hasCustomPrimaryHover =
    !!color.primaryHover &&
    !color.primaryHover.includes('var(--accent-hover)') &&
    !color.primaryHover.includes('var(--accent-primary-hover)');
  const safePrimary = hasCustomPrimary ? color.primary : 'var(--accent-primary)';
  const safePrimaryHover = hasCustomPrimaryHover ? color.primaryHover : 'var(--accent-primary-hover)';
  const primaryDecls = hasCustomPrimary
    ? `--accent-primary: ${color.primary};\n  --atom-color-primary: ${color.primary};\n  --atom-primary: ${color.primary};${
        parseCssColor(color.primary)
          ? `\n  --atom-text-on-primary: ${pickOnPrimaryColor(color.primary.trim())};`
          : ''
      }`
    : '';
  const primaryHoverDecls = hasCustomPrimaryHover
    ? `--accent-hover: ${color.primaryHover};\n  --accent-primary-hover: ${color.primaryHover};\n  --atom-color-primary-hover: ${color.primaryHover};\n  --atom-primary-hover: ${color.primaryHover};`
    : '';
  const isDark = isDarkColor(color.bgPrimary);
  const textPrimary = readableTextColor(color.textPrimary, color.bgPrimary, color.bgSecondary);
  const textSecondary = readableTextColor(color.textSecondary, color.bgPrimary, color.bgSecondary);
  const textMuted = readableTextColor(color.textMuted, color.bgPrimary, color.bgSecondary);
  // Accent-as-text (ghost/soft buttons, subtle badges, errors): adjust
  // each accent against this theme's backgrounds, mirroring preset
  // compile, so a light brand color does not vanish as text. Info has no
  // live-theme color; its base fill (#1b64da, palette blue.600) stays.
  const accentDecl = (name: string, hex: string) =>
    parseCssColor(hex)
      ? `\n  --atom-text-${name}-accent: ${accessibleAccentText(hex.trim(), accentTextBackgrounds(hex.trim(), [color.bgPrimary, color.bgSecondary]))};`
      : '';
  const accentDecls =
    accentDecl('primary', hasCustomPrimary ? color.primary : '#1b64da') + // atom-ignore: base primary fill when theme keeps the default
    accentDecl('success', color.statusSuccess) +
    accentDecl('danger', color.statusDanger) +
    accentDecl('warning', color.statusWarning) +
    accentDecl('info', '#1b64da'); // atom-ignore: base info fill, no live-theme info color
  // atom-ignore-start: secondary fallbacks are raw color data written into the generated theme CSS
  const secondaryFallback = isDark ? '#334155' : '#e2e8f0';
  const secondaryHoverFallback = isDark ? '#475569' : '#cbd5e1';
  const secondarySubtleFallback = isDark ? '#1e293b' : '#f8fafc';
  // atom-ignore-end

  // Detect font import if Google font selected
  let fontImportCSS = '';
  for (const [fontKey, importRule] of Object.entries(FONT_IMPORT_MAP)) {
    if (typography.fontFamily.includes(fontKey)) {
      fontImportCSS = `${importRule}\n`;
      break;
    }
  }

  return `
${fontImportCSS}/* [AtomDesignToken] Live Injected Theme Variables */
:root, .dark, [data-theme="dark"], [data-theme="light"] {
  /* Font Family */
  --font-sans: ${typography.fontFamily};
  --atom-font-sans: ${typography.fontFamily};

  /* Semantic Colors */
  ${primaryDecls}
  ${primaryHoverDecls}
  --accent-light: ${color.primaryLight};
  --bg-primary: ${color.bgPrimary};
  --bg-secondary: ${color.bgSecondary};
  --text-primary: ${textPrimary};
  --text-secondary: ${textSecondary};
  --text-muted: ${textMuted};
  --border-subtle: ${color.borderSubtle};
  --border-strong: ${color.borderStrong};

  /* Atom System Specific Variables & Universal Aliases */
  --atom-text-primary: ${textPrimary};
  --atom-text-secondary: ${textSecondary};
  --atom-text-muted: ${textMuted};
  --atom-bg-primary: ${color.bgPrimary};
  --atom-bg-secondary: ${color.bgSecondary};
  --atom-bg-surface: ${color.bgSecondary};
  --atom-bg-muted: ${color.bgSecondary};
  --atom-border-subtle: ${color.borderSubtle};
  --atom-border-strong: ${color.borderStrong};
  --atom-navbar-default-background: ${color.bgPrimary};
  --atom-navbar-default-borderColor: ${color.borderSubtle};
  --atom-navbar-default-textColor: ${textSecondary};
  --atom-navbar-default-activeText: ${safePrimary};
  --atom-nav-default-textColor: ${textSecondary};
  --atom-nav-default-activeBackground: ${color.bgSecondary};
  --atom-nav-default-activeText: ${textPrimary};

  /* Atom System Specific Variables */
  --atom-color-primary-subtle: ${color.primaryLight};
  --atom-primary-light: ${color.primaryLight};
  --atom-color-secondary: ${color.secondary || secondaryFallback};
  --atom-color-secondary-hover: ${color.secondaryHover || secondaryHoverFallback};
  --atom-color-secondary-subtle: ${color.secondaryLight || secondarySubtleFallback};
  --atom-secondary: var(--atom-color-secondary);
  --atom-secondary-hover: var(--atom-color-secondary-hover);
  --atom-secondary-light: var(--atom-color-secondary-subtle);
  --atom-color-bg: ${color.bgPrimary};
  --atom-color-surface: ${color.bgSecondary};
  --atom-color-text: ${textPrimary};
  --atom-color-text-secondary: ${textSecondary};
  --atom-color-border: ${color.borderSubtle};
  --atom-status-success: ${color.statusSuccess};
  --atom-status-danger: ${color.statusDanger};
  --atom-status-warning: ${color.statusWarning};
  --atom-color-success: ${color.statusSuccess};
  --atom-color-danger: ${color.statusDanger};
  --atom-color-warning: ${color.statusWarning};
  --atom-color-success-subtle: color-mix(in srgb, ${color.statusSuccess} 12%, transparent);
  --atom-color-danger-subtle: color-mix(in srgb, ${color.statusDanger} 12%, transparent);
  --atom-color-warning-subtle: color-mix(in srgb, ${color.statusWarning} 12%, transparent);
  --atom-color-info-subtle: color-mix(in srgb, var(--atom-color-info) 12%, transparent);
  --atom-color-destructive: ${color.statusDanger};
  --atom-color-success-hover: color-mix(in srgb, ${color.statusSuccess} 85%, black);
  --atom-color-danger-hover: color-mix(in srgb, ${color.statusDanger} 85%, black);
  --atom-color-warning-hover: color-mix(in srgb, ${color.statusWarning} 85%, black);
  --atom-success: var(--atom-color-success);
  --atom-success-hover: var(--atom-color-success-hover);
  --atom-success-light: var(--atom-color-success-subtle);
  --atom-destructive: var(--atom-color-danger);
  --atom-destructive-hover: var(--atom-color-danger-hover);
  --atom-destructive-light: var(--atom-color-danger-subtle);
  --atom-warning: var(--atom-color-warning);
  --atom-warning-hover: var(--atom-color-warning-hover);
  --atom-warning-light: var(--atom-color-warning-subtle);
  --atom-info-light: var(--atom-color-info-subtle);
  --atom-text-inverse: ${color.bgPrimary};${parseCssColor(color.statusSuccess) ? `\n  --atom-text-on-success: ${pickOnPrimaryColor(color.statusSuccess.trim())};` : ''}${parseCssColor(color.statusDanger) ? `\n  --atom-text-on-danger: ${pickOnPrimaryColor(color.statusDanger.trim())};` : ''}${parseCssColor(color.statusWarning) ? `\n  --atom-text-on-warning: ${pickOnPrimaryColor(color.statusWarning.trim())};` : ''}${accentDecls}
  --atom-radius: ${borderRadius};
  --atom-radius-md: ${borderRadius};
  --radius: ${borderRadius};

  /* All Atom UI Component CSS Variable Mappings */
  --atom-btn-radius: ${borderRadius};
  --atom-btn-py: ${theme.buttonSpacing?.paddingY || '8px'};
  --atom-btn-px: ${theme.buttonSpacing?.paddingX || '16px'};
  --atom-btn-py-sm: calc((${theme.buttonSpacing?.paddingY || '8px'}) * 0.5);
  --atom-btn-px-sm: calc((${theme.buttonSpacing?.paddingX || '16px'}) * 0.625);
  --atom-btn-py-lg: calc((${theme.buttonSpacing?.paddingY || '8px'}) * 1.5);
  --atom-btn-px-lg: calc((${theme.buttonSpacing?.paddingX || '16px'}) * 1.5);
  --atom-input-radius: ${borderRadius};
  --atom-card-radius: ${borderRadius};
  --atom-card-bg: ${color.bgSecondary};
  --atom-card-border: ${color.borderSubtle};
  --atom-tree-bg: ${color.bgSecondary};
  --atom-tree-border: ${color.borderSubtle};
  --atom-tree-selected-bg: ${color.primaryLight};
  --atom-tree-selected-text: ${color.primary};

  /* Typography Variables */
  --atom-font-h1-size: ${typography.h1.fontSize}px;
  --atom-font-h1-lh: ${typography.h1.lineHeight};
  --atom-font-h1-weight: ${typography.h1.fontWeight};
  --atom-font-h1-spacing: ${typography.h1.letterSpacing};

  --atom-font-h2-size: ${typography.h2.fontSize}px;
  --atom-font-h2-lh: ${typography.h2.lineHeight};
  --atom-font-h2-weight: ${typography.h2.fontWeight};
  --atom-font-h2-spacing: ${typography.h2.letterSpacing};

  --atom-font-h3-size: ${typography.h3.fontSize}px;
  --atom-font-h3-lh: ${typography.h3.lineHeight};
  --atom-font-h3-weight: ${typography.h3.fontWeight};
  --atom-font-h3-spacing: ${typography.h3.letterSpacing};

  --atom-font-h4-size: ${typography.h4.fontSize}px;
  --atom-font-h4-lh: ${typography.h4.lineHeight};
  --atom-font-h4-weight: ${typography.h4.fontWeight};
  --atom-font-h4-spacing: ${typography.h4.letterSpacing};

  --atom-font-h5-size: ${typography.h5.fontSize}px;
  --atom-font-h5-lh: ${typography.h5.lineHeight};
  --atom-font-h5-weight: ${typography.h5.fontWeight};
  --atom-font-h5-spacing: ${typography.h5.letterSpacing};

  --atom-font-h6-size: ${typography.h6.fontSize}px;
  --atom-font-h6-lh: ${typography.h6.lineHeight};
  --atom-font-h6-weight: ${typography.h6.fontWeight};
  --atom-font-h6-spacing: ${typography.h6.letterSpacing};

  --atom-font-body-size: ${typography.body.fontSize}px;
  --atom-font-body-lh: ${typography.body.lineHeight};
  --atom-font-body-weight: ${typography.body.fontWeight};
  --atom-font-body-spacing: ${typography.body.letterSpacing};

  --atom-font-sm-size: ${typography.sm.fontSize}px;
  --atom-font-sm-lh: ${typography.sm.lineHeight};
  --atom-font-sm-weight: ${typography.sm.fontWeight};
  --atom-font-sm-spacing: ${typography.sm.letterSpacing};

  --atom-font-xs-size: ${typography.xs.fontSize}px;
  --atom-font-xs-lh: ${typography.xs.lineHeight};
  --atom-font-xs-weight: ${typography.xs.fontWeight};
  --atom-font-xs-spacing: ${typography.xs.letterSpacing};
}

/* Typography Tag Overrides (Applied globally with high priority) */
h1, .atom-h1 {
  font-size: ${typography.h1.fontSize}px !important;
  line-height: ${typography.h1.lineHeight} !important;
  font-weight: ${typography.h1.fontWeight} !important;
  letter-spacing: ${typography.h1.letterSpacing} !important;
}

h2, .atom-h2 {
  font-size: ${typography.h2.fontSize}px !important;
  line-height: ${typography.h2.lineHeight} !important;
  font-weight: ${typography.h2.fontWeight} !important;
  letter-spacing: ${typography.h2.letterSpacing} !important;
}

h3, .atom-h3 {
  font-size: ${typography.h3.fontSize}px !important;
  line-height: ${typography.h3.lineHeight} !important;
  font-weight: ${typography.h3.fontWeight} !important;
  letter-spacing: ${typography.h3.letterSpacing} !important;
}

h4, .atom-h4 {
  font-size: ${typography.h4.fontSize}px !important;
  line-height: ${typography.h4.lineHeight} !important;
  font-weight: ${typography.h4.fontWeight} !important;
  letter-spacing: ${typography.h4.letterSpacing} !important;
}

h5, .atom-h5 {
  font-size: ${typography.h5.fontSize}px !important;
  line-height: ${typography.h5.lineHeight} !important;
  font-weight: ${typography.h5.fontWeight} !important;
  letter-spacing: ${typography.h5.letterSpacing} !important;
}

h6, .atom-h6 {
  font-size: ${typography.h6.fontSize}px !important;
  line-height: ${typography.h6.lineHeight} !important;
  font-weight: ${typography.h6.fontWeight} !important;
  letter-spacing: ${typography.h6.letterSpacing} !important;
}

/* Body & Paragraph styles */
html, body, button, input, select, textarea, h1, h2, h3, h4, h5, h6 {
  font-family: ${typography.fontFamily} !important;
}

body {
  background-color: ${color.bgPrimary};
  color: ${textPrimary};
}

.atom-body, p:not([class*="text-xs"]):not([class*="text-sm"]) {
  font-size: ${typography.body.fontSize}px;
  line-height: ${typography.body.lineHeight};
  font-weight: ${typography.body.fontWeight};
  letter-spacing: ${typography.body.letterSpacing};
}

/* Small & Micro texts */
.text-sm, small, .atom-sm {
  font-size: ${typography.sm.fontSize}px;
  line-height: ${typography.sm.lineHeight};
  font-weight: ${typography.sm.fontWeight};
  letter-spacing: ${typography.sm.letterSpacing};
}

.text-xs, .atom-xs {
  font-size: ${typography.xs.fontSize}px;
  line-height: ${typography.xs.lineHeight};
  font-weight: ${typography.xs.fontWeight};
  letter-spacing: ${typography.xs.letterSpacing};
}

/* Card & Surface Synchronizations */
html.dark {
  --color-neutral-900: ${color.bgSecondary};
  --color-neutral-850: ${color.bgSecondary};
}

/* Global Component Surface Overrides */
.atom-card, .atom-modal, .atom-sheet, .atom-tree, .atom-table, .atom-input, .atom-button {
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, border-radius 0.2s ease;
}

.atom-button-primary {
  background-color: ${safePrimary} !important;
  color: var(--atom-text-on-primary) !important;
  border-radius: ${borderRadius} !important;
}

@media (hover: hover) and (pointer: fine) {
  .atom-button-primary:hover {
    background-color: ${safePrimaryHover} !important;
  }
}

.atom-card {
  background-color: ${color.bgSecondary} !important;
  border-color: ${color.borderSubtle} !important;
  border-radius: ${borderRadius} !important;
}

.atom-tree-node.is-selected {
  background-color: ${color.primaryLight} !important;
  color: ${safePrimary} !important;
  border-radius: ${borderRadius} !important;
}

html.dark .bg-white:not([data-keep-white]):not([role="switch"]):not([aria-hidden="true"]) {
  background-color: ${color.bgSecondary} !important;
}

html.dark .border-(--border-subtle),
html.dark .border-(--border-subtle)\\/80 {
  border-color: ${color.borderSubtle} !important;
}

/* Ensure tab active pills and chips using dark:bg-white take brand accent */
html.dark [class*="dark:bg-white"]:not([data-keep-white]) {
  background-color: ${safePrimary} !important;
  color: var(--atom-text-on-primary) !important;
}
`.trim();
}

/**
 * Hex 색상의 명도(Luminance)를 계산하여 다크 테마 여부를 판별합니다.
 */
export function isDarkColor(hexColor: string): boolean {
  if (!hexColor || typeof hexColor !== 'string') return false;
  const clean = hexColor.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  }
  if (clean.length < 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

/**
 * 스튜디오 진입 시 기본 테마를 자동 적용해도 되는지.
 * 사용자가 토글로 저장한 색상 모드(savedBgPrimary)와 반대 모드면
 * 자동 적용이 그 선택을 덮고 다시 저장해 버리므로 막는다.
 * URL 등으로 테마를 명시한 경우(explicit)는 사용자 선택이라 적용한다.
 */
export function canApplyInitialStudioTheme(
  savedBgPrimary: string | null,
  themeMode: 'light' | 'dark',
  explicit: boolean
): boolean {
  if (explicit || !savedBgPrimary) return true;
  const savedMode = isDarkColor(savedBgPrimary) ? 'dark' : 'light';
  return savedMode === themeMode;
}

/**
 * DOM에 실시간 스타일 태그를 주입하거나 갱신합니다.
 * 다크/라이트 테마에 따라 html 태그의 dark 클래스 및 data-theme 속성을 자동 동기화합니다.
 */
export function applyThemeToDOM(theme: ThemeConfig): void {
  if (typeof document === 'undefined') return;

  const isDark = isDarkColor(theme.color.bgPrimary);
  // ThemeSwitcher가 :root 인라인 변수로 박아둔 값이 주입 스타일시트를 덮으므로,
  // 토글이 실제로 먹도록 핵심 변수는 인라인으로도 동기화한다.
  const root = document.documentElement;
  const c = theme.color;
  const inlineVars: Array<[string, string]> = [
    ['--bg-primary', c.bgPrimary], ['--atom-bg-primary', c.bgPrimary],
    ['--bg-secondary', c.bgSecondary], ['--atom-bg-secondary', c.bgSecondary],
    ['--atom-bg-surface', c.bgSecondary], ['--atom-bg-muted', c.bgSecondary],
    // Secondary button surfaces read --atom-color-secondary; without an
    // inline sync the light value pinned by ThemeSwitcher survives the
    // dark toggle and inactive tabs render white-on-white.
    // atom-ignore-start: secondary fallbacks are raw color data synced inline
    ['--atom-color-secondary', c.secondary || (isDark ? '#334155' : '#e2e8f0')],
    ['--atom-color-secondary-hover', c.secondaryHover || (isDark ? '#475569' : '#cbd5e1')],
    // atom-ignore-end
    ['--atom-color-secondary-subtle', c.secondaryLight || c.bgSecondary],
    ['--text-primary', readableTextColor(c.textPrimary, c.bgPrimary, c.bgSecondary)],
    ['--atom-text-primary', readableTextColor(c.textPrimary, c.bgPrimary, c.bgSecondary)],
    ['--text-secondary', readableTextColor(c.textSecondary, c.bgPrimary, c.bgSecondary)],
    ['--atom-text-secondary', readableTextColor(c.textSecondary, c.bgPrimary, c.bgSecondary)],
    ['--text-muted', readableTextColor(c.textMuted, c.bgPrimary, c.bgSecondary)],
    ['--atom-text-muted', readableTextColor(c.textMuted, c.bgPrimary, c.bgSecondary)],
    ['--border-subtle', c.borderSubtle], ['--atom-border-subtle', c.borderSubtle],
    ['--border-strong', c.borderStrong], ['--atom-border-strong', c.borderStrong],
    // ThemeSwitcher also pins primary/status/radius inline; without
    // syncing them here a studio/floating-editor edit after picking a
    // preset kept the preset brand/status/radius (inline beats the
    // live stylesheet) while reporting the new theme applied.
    ['--atom-color-primary-subtle', c.primaryLight],
    ['--atom-primary-light', c.primaryLight],
    ['--accent-light', c.primaryLight],
    ['--atom-color-success', c.statusSuccess], ['--atom-status-success', c.statusSuccess],
    ['--atom-color-danger', c.statusDanger], ['--atom-status-danger', c.statusDanger],
    ['--atom-color-destructive', c.statusDanger],
    ['--atom-color-warning', c.statusWarning], ['--atom-status-warning', c.statusWarning],
    ['--atom-text-inverse', c.bgPrimary],
    ['--atom-radius', theme.borderRadius], ['--atom-radius-md', theme.borderRadius],
    ['--radius', theme.borderRadius],
  ];
  for (const [prop, value] of inlineVars) root.style.setProperty(prop, value);
  // A placeholder primary/hover means "keep the default": drop any
  // inline pin a preset selection left so the stylesheet value (the
  // selected preset's brand) applies instead of a stale literal.
  const syncPrimaryPin = (value: string, placeholders: string[], props: string[]) => {
    if (value && !placeholders.some((p) => value.includes(p))) {
      for (const prop of props) root.style.setProperty(prop, value);
    } else {
      for (const prop of props) root.style.removeProperty(prop);
    }
  };
  syncPrimaryPin(c.primary, ['var(--accent-primary)', 'var(--atom-color-primary)'], [
    '--accent-primary', '--atom-color-primary', '--atom-primary',
  ]);
  syncPrimaryPin(c.primaryHover, ['var(--accent-hover)', 'var(--accent-primary-hover)'], [
    '--accent-hover', '--accent-primary-hover', '--atom-color-primary-hover', '--atom-primary-hover',
  ]);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  if (isDark) {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  }

  let styleTag = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = STYLE_ELEMENT_ID;
    document.head.appendChild(styleTag);
  }

  styleTag.textContent = generateThemeCSS(theme);
}

/**
 * 순수 CSS 복사용 코드 생성
 */
export function exportToCSS(theme: ThemeConfig): string {
  return generateThemeCSS(theme);
}

/**
 * Tailwind Config 확장 객체 코드 생성
 */
export function exportToTailwind(theme: ThemeConfig): string {
  const { color, typography, borderRadius } = theme;

  const tailwindSnippet = {
    theme: {
      extend: {
        colors: {
          brand: {
            primary: color.primary,
            hover: color.primaryHover,
            light: color.primaryLight,
          },
          surface: {
            DEFAULT: color.bgPrimary,
            secondary: color.bgSecondary,
          },
          border: {
            subtle: color.borderSubtle,
            strong: color.borderStrong,
          },
          status: {
            success: color.statusSuccess,
            danger: color.statusDanger,
            warning: color.statusWarning,
          },
        },
        fontSize: {
          h1: [`${typography.h1.fontSize}px`, { lineHeight: `${typography.h1.lineHeight}`, fontWeight: `${typography.h1.fontWeight}`, letterSpacing: typography.h1.letterSpacing }],
          h2: [`${typography.h2.fontSize}px`, { lineHeight: `${typography.h2.lineHeight}`, fontWeight: `${typography.h2.fontWeight}`, letterSpacing: typography.h2.letterSpacing }],
          h3: [`${typography.h3.fontSize}px`, { lineHeight: `${typography.h3.lineHeight}`, fontWeight: `${typography.h3.fontWeight}`, letterSpacing: typography.h3.letterSpacing }],
          h4: [`${typography.h4.fontSize}px`, { lineHeight: `${typography.h4.lineHeight}`, fontWeight: `${typography.h4.fontWeight}`, letterSpacing: typography.h4.letterSpacing }],
          h5: [`${typography.h5.fontSize}px`, { lineHeight: `${typography.h5.lineHeight}`, fontWeight: `${typography.h5.fontWeight}`, letterSpacing: typography.h5.letterSpacing }],
          h6: [`${typography.h6.fontSize}px`, { lineHeight: `${typography.h6.lineHeight}`, fontWeight: `${typography.h6.fontWeight}`, letterSpacing: typography.h6.letterSpacing }],
          body: [`${typography.body.fontSize}px`, { lineHeight: `${typography.body.lineHeight}`, fontWeight: `${typography.body.fontWeight}`, letterSpacing: typography.body.letterSpacing }],
          sm: [`${typography.sm.fontSize}px`, { lineHeight: `${typography.sm.lineHeight}`, fontWeight: `${typography.sm.fontWeight}`, letterSpacing: typography.sm.letterSpacing }],
          xs: [`${typography.xs.fontSize}px`, { lineHeight: `${typography.xs.lineHeight}`, fontWeight: `${typography.xs.fontWeight}`, letterSpacing: typography.xs.letterSpacing }],
        },
        borderRadius: {
          custom: borderRadius,
        },
      },
    },
  };

  return `// tailwind.config.ts\nimport type { Config } from 'tailwindcss';\n\nexport default ${JSON.stringify(tailwindSnippet, null, 2)} as Config;`;
}

/**
 * W3C Design Token Community Group (DTCG) 호환 tokens.json 생성
 */
export function exportToTokensJson(theme: ThemeConfig): string {
  const { color, typography, borderRadius } = theme;

  const dtcgTokens = {
    $schema: 'https://design-tokens.github.io/community-group/format/',
    color: {
      brand: {
        primary: { $value: color.primary, $type: 'color' },
        hover: { $value: color.primaryHover, $type: 'color' },
        subtle: { $value: color.primaryLight, $type: 'color' },
      },
      surface: {
        background: { $value: color.bgPrimary, $type: 'color' },
        secondary: { $value: color.bgSecondary, $type: 'color' },
      },
      text: {
        primary: { $value: color.textPrimary, $type: 'color' },
        secondary: { $value: color.textSecondary, $type: 'color' },
        muted: { $value: color.textMuted, $type: 'color' },
      },
      border: {
        subtle: { $value: color.borderSubtle, $type: 'color' },
        strong: { $value: color.borderStrong, $type: 'color' },
      },
    },
    typography: {
      h1: {
        fontSize: { $value: `${typography.h1.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h1.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h1.fontWeight, $type: 'fontWeight' },
      },
      h2: {
        fontSize: { $value: `${typography.h2.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h2.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h2.fontWeight, $type: 'fontWeight' },
      },
      h3: {
        fontSize: { $value: `${typography.h3.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h3.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h3.fontWeight, $type: 'fontWeight' },
      },
      h4: {
        fontSize: { $value: `${typography.h4.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h4.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h4.fontWeight, $type: 'fontWeight' },
      },
      h5: {
        fontSize: { $value: `${typography.h5.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h5.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h5.fontWeight, $type: 'fontWeight' },
      },
      h6: {
        fontSize: { $value: `${typography.h6.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.h6.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.h6.fontWeight, $type: 'fontWeight' },
      },
      body: {
        fontSize: { $value: `${typography.body.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.body.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.body.fontWeight, $type: 'fontWeight' },
      },
      sm: {
        fontSize: { $value: `${typography.sm.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.sm.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.sm.fontWeight, $type: 'fontWeight' },
      },
      xs: {
        fontSize: { $value: `${typography.xs.fontSize}px`, $type: 'dimension' },
        lineHeight: { $value: typography.xs.lineHeight, $type: 'number' },
        fontWeight: { $value: typography.xs.fontWeight, $type: 'fontWeight' },
      },
    },
    borderRadius: {
      default: { $value: borderRadius, $type: 'dimension' },
    },
  };

  return JSON.stringify(dtcgTokens, null, 2);
}
