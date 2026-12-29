'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Palette, Sun, Moon, Check, X, RotateCcw, Type, Maximize2, Sparkles } from 'lucide-react';
import { atomTokens } from '../../lib/tokens';
import { INITIAL_STUDIO_THEMES, StudioTheme } from '../../lib/data/themeData';
import { INITIAL_PALETTE_VARIABLES } from '../../lib/data/studioData';
import { injectWebfontLink } from '../../lib/services/themeEngine';
import { NativeSelect } from './Select';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card } from './Card';
import { TabsList, TabsTrigger, TabsContent } from './Tabs';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { nextNavIndex, typeaheadIndex, typeaheadQuery, type TypeaheadState } from './keyboardNav';


/** localStorage can throw in sandboxed (opaque-origin) documents, e.g. the
 *  /blocks preview iframe; theme persistence must never crash rendering. */
function safeStorageGet(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function safeStorageSet(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); } catch { /* sandboxed */ }
}
function safeStorageRemove(key: string): void {
  try { window.localStorage.removeItem(key); } catch { /* sandboxed */ }
}

export type NavThemeId = 'default' | 'dark-sidebar' | 'accent-nav' | 'minimal';

export interface ThemeSwitcherProps extends DataAttrs {
  /** Visual presentation type: 'dropdown' | 'pills' | 'compact' | 'floating' | 'staged' */
  variant?: 'dropdown' | 'pills' | 'compact' | 'floating' | 'staged';
  /** Registered type (manifest): standard is the inline label + control row. */
  componentType?: 'standard';
  /** Control size */
  size?: 'sm' | 'md' | 'lg';
  /** Custom theme list; defaults to themes from tokens/tokens.json */
  themes?: StudioTheme[];
  /** Controlled active theme ID */
  value?: string;
  /** Initial theme ID; defaults to activeThemeId in tokens/tokens.json */
  defaultThemeId?: string;
  /** localStorage key to persist selected theme, or false to disable */
  persistKey?: string | false;
  /** Optional label shown next to the switcher */
  label?: string;
  /** Whether to show light/dark mode badge in dropdown mode */
  showModeBadge?: boolean;
  /** Allow floating switcher to appear in production (defaults to false: local/dev only) */
  allowInProduction?: boolean;
  /** Additional className for wrapper */
  className?: string;
  /** Callback fired when theme changes */
  onThemeChange?: (theme: StudioTheme) => void;
  /** Callback fired when navigation theme changes in staged mode */
  onNavThemeChange?: (navTheme: NavThemeId) => void;
  /** Internal strings language; defaults to 'ko'. */
  locale?: AtomLocale;
}

interface TokenOverrides {
  radius?: string;
  spacing?: string;
  fontFamily?: string;
  fontCdnUrl?: string;
  fontSize?: string;
  iconSize?: string;
  iconStroke?: string;
  iconColor?: string;
}

const OVERRIDES_STORAGE_KEY = 'atom-floating-token-overrides';
const ICON_STYLE_ID = 'atom-floating-icon-overrides';

const STUDIO_FONT_OPTIONS = [
  {
    label: 'Spoqa Han Sans Neo',
    value: "'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif",
    cdnUrl: 'https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css',
  },
  {
    label: 'Pretendard',
    value: "'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css',
  },
  {
    label: 'Inter',
    value: "'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  },
  {
    label: 'Noto Sans KR',
    value: "'Noto Sans KR', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    cdnUrl: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap',
  },
  {
    label: 'JetBrains Mono',
    value: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    cdnUrl: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap',
  },
];

export function applyTokenOverridesToRoot(overrides: TokenOverrides): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  // Clearing overrides (preset select / reset) must drop the inline pins
  // they set, or the old spacing/font/radius-lg keep rendering over the
  // newly selected preset while the UI reports overrides cleared.
  // --radius/--atom-radius-md are exempt: the clear call sites re-apply
  // the studio theme first, so those pins belong to the preset.
  if (overrides.radius) {
    root.style.setProperty('--radius', overrides.radius);
    root.style.setProperty('--atom-radius-md', overrides.radius);
    root.style.setProperty('--atom-radius-lg', overrides.radius);
  } else {
    root.style.removeProperty('--atom-radius-lg');
  }
  if (overrides.spacing) {
    root.style.setProperty('--atom-layout-gutter', overrides.spacing);
    root.style.setProperty('--atom-space-4', overrides.spacing);
  } else {
    root.style.removeProperty('--atom-layout-gutter');
    root.style.removeProperty('--atom-space-4');
  }
  if (overrides.fontFamily) {
    root.style.setProperty('--font-sans', overrides.fontFamily);
    root.style.setProperty('--atom-font-sans', overrides.fontFamily);
    if (overrides.fontCdnUrl) injectWebfontLink(overrides.fontCdnUrl);
  } else {
    root.style.removeProperty('--font-sans');
    root.style.removeProperty('--atom-font-sans');
  }
  if (overrides.fontSize) {
    root.style.fontSize = overrides.fontSize;
    root.style.setProperty('--atom-typography-base', overrides.fontSize);
  } else {
    root.style.removeProperty('font-size');
    root.style.removeProperty('--atom-typography-base');
  }

  let iconStyleEl = document.getElementById(ICON_STYLE_ID) as HTMLStyleElement | null;
  if (overrides.iconSize || overrides.iconStroke || overrides.iconColor) {
    if (!iconStyleEl) {
      iconStyleEl = document.createElement('style');
      iconStyleEl.id = ICON_STYLE_ID;
      document.head.appendChild(iconStyleEl);
    }
    const rules: string[] = [];
    if (overrides.iconSize) {
      rules.push(`width: ${overrides.iconSize} !important; height: ${overrides.iconSize} !important;`);
    }
    if (overrides.iconStroke) {
      rules.push(`stroke-width: ${overrides.iconStroke} !important;`);
    }
    if (overrides.iconColor) {
      rules.push(`color: ${overrides.iconColor} !important;`);
    }
    iconStyleEl.textContent = `svg.lucide { ${rules.join(' ')} }`;
  } else if (iconStyleEl) {
    iconStyleEl.remove();
  }
}

/**
 * 마운트 시점의 자동 적용이 사용자가 토글로 정한 색상 모드를 덮어도 되는지.
 * 루트에 이미 반대 모드(data-theme)가 찍혀 있으면 사용자 선택이 우선한다.
 * 테마를 직접 고르는 selectTheme 경로는 이 가드를 거치지 않는다.
 */
export function canApplyStudioThemeOnMount(
  rootDataTheme: string | null,
  themeMode: 'light' | 'dark'
): boolean {
  return !rootDataTheme || rootDataTheme === themeMode;
}

export function applyBaseModeToRoot(mode: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.colorScheme = mode;

  const entries: Array<[string, string]> =
    mode === 'dark'
      ? [
          ['--atom-bg-primary', '#0a0a0a'],
          ['--bg-primary', '#0a0a0a'],
          ['--atom-bg-secondary', '#141414'],
          ['--atom-bg-surface', '#141414'],
          ['--atom-bg-muted', '#141414'],
          ['--bg-secondary', '#141414'],
          ['--atom-text-primary', '#f8fafc'],
          ['--text-primary', '#f8fafc'],
          ['--atom-text-secondary', '#cbd5e1'],
          ['--text-secondary', '#cbd5e1'],
          ['--atom-text-muted', '#94a3b8'],
          ['--text-muted', '#94a3b8'],
          ['--atom-border-subtle', '#262626'],
          ['--border-subtle', '#262626'],
          ['--atom-border-strong', '#404040'],
          ['--border-strong', '#404040'],
          ['--atom-text-inverse', '#0a0a0a'],
        ]
      : [
          ['--atom-bg-primary', '#ffffff'],
          ['--bg-primary', '#ffffff'],
          ['--atom-bg-secondary', '#f8fafc'],
          ['--atom-bg-surface', '#f8fafc'],
          ['--atom-bg-muted', '#f8fafc'],
          ['--bg-secondary', '#f8fafc'],
          ['--atom-text-primary', '#0f172a'],
          ['--text-primary', '#0f172a'],
          ['--atom-text-secondary', '#475569'],
          ['--text-secondary', '#475569'],
          ['--atom-text-muted', '#64748b'],
          ['--text-muted', '#64748b'],
          ['--atom-border-subtle', '#e2e8f0'],
          ['--border-subtle', '#e2e8f0'],
          ['--atom-border-strong', '#cbd5e1'],
          ['--border-strong', '#cbd5e1'],
          ['--atom-text-inverse', '#ffffff'],
        ];

  for (const [prop, val] of entries) {
    root.style.setProperty(prop, val);
  }
}

export function applyPrimaryColorToRoot(
  primary: string,
  primaryHover?: string,
  primaryLight?: string
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const entries: Array<[string, string | undefined]> = [
    ['--atom-color-primary', primary],
    ['--atom-primary', primary],
    ['--accent-primary', primary],
    ['--atom-color-primary-hover', primaryHover || primary],
    ['--accent-primary-hover', primaryHover || primary],
    ['--atom-color-primary-subtle', primaryLight],
    ['--atom-primary-light', primaryLight],
    ['--accent-light', primaryLight],
  ];
  for (const [prop, val] of entries) {
    if (val) root.style.setProperty(prop, val);
  }
}

export function applyNavThemeToRoot(navTheme: NavThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-atom-nav-theme', navTheme);
}

/**
 * Applies a StudioTheme's semantic CSS variables and `data-atom-theme` attribute to `:root`.
 */
export function applyStudioThemeToRoot(theme: StudioTheme): void {
  if (typeof document === 'undefined') return;
  const legacyStyle = document.getElementById('atom-theme-live-engine-style');
  if (legacyStyle) legacyStyle.remove();
  const root = document.documentElement;
  root.setAttribute('data-atom-theme', theme.id);
  // 헤더 토글(applyThemeToDOM)과 같은 모드 표식을 유지해야
  // .dark / [data-theme] 기반 스타일과 실제 표면 색상이 어긋나지 않는다.
  root.setAttribute('data-theme', theme.mode);
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.colorScheme = theme.mode;

  const c = theme.colors;
  const fallbackSecondary = c.secondary || c.bgSecondary;
  const fallbackSecondaryHover = c.secondaryHover || c.borderStrong;
  const entries: Array<[string, string | undefined]> = [
    ['--atom-color-primary', c.primary],
    ['--atom-primary', c.primary],
    ['--accent-primary', c.primary],
    ['--atom-color-primary-hover', c.primaryHover],
    ['--accent-primary-hover', c.primaryHover],
    ['--atom-color-primary-subtle', c.primaryLight],
    ['--atom-color-secondary', fallbackSecondary],
    ['--atom-color-secondary-hover', fallbackSecondaryHover],
    ['--atom-color-secondary-subtle', c.secondaryLight || c.bgSecondary],
    ['--atom-bg-primary', c.bgPrimary],
    ['--bg-primary', c.bgPrimary],
    ['--atom-bg-secondary', c.bgSecondary],
    ['--atom-bg-surface', c.bgSecondary],
    ['--atom-bg-muted', c.bgSecondary],
    ['--bg-secondary', c.bgSecondary],
    ['--atom-text-primary', c.textPrimary],
    ['--text-primary', c.textPrimary],
    ['--atom-text-secondary', c.textSecondary],
    ['--text-secondary', c.textSecondary],
    ['--atom-text-muted', c.textMuted],
    ['--text-muted', c.textMuted],
    ['--atom-border-subtle', c.borderSubtle],
    ['--border-subtle', c.borderSubtle],
    ['--atom-border-strong', c.borderStrong],
    ['--border-strong', c.borderStrong],
    ['--atom-color-success', c.statusSuccess],
    ['--atom-status-success', c.statusSuccess],
    // A prior live edit pins danger/status/radius-md/inverse inline;
    // selecting a preset must overwrite those pins, not just the
    // destructive alias, or the live values survive the preset.
    ['--atom-color-danger', c.statusDanger],
    ['--atom-status-danger', c.statusDanger],
    ['--atom-color-destructive', c.statusDanger],
    ['--atom-color-warning', c.statusWarning],
    ['--atom-status-warning', c.statusWarning],
    ['--atom-primary-light', c.primaryLight],
    ['--accent-light', c.primaryLight],
    ['--atom-text-inverse', c.bgPrimary],
    ['--atom-radius', theme.borderRadius],
    ['--atom-radius-md', theme.borderRadius],
    ['--radius', theme.borderRadius],
  ];

  for (const [prop, value] of entries) {
    if (value) root.style.setProperty(prop, value);
  }
}

/**
 * Embeddable ThemeSwitcher component that loads themes & tokens from AtomSystem Studio (`tokens/tokens.json`)
 * and applies the selected theme and token overrides across the entire project in real time.
 */
export const ThemeSwitcher = React.forwardRef<HTMLDivElement, ThemeSwitcherProps>(({
  variant = 'dropdown',
  componentType,
  size = 'md',
  themes: themesProp,
  value,
  defaultThemeId,
  persistKey = 'atom-active-theme',
  label,
  showModeBadge = true,
  allowInProduction = false,
  className = '',
  onThemeChange,
  onNavThemeChange,
  locale,
  ...rest
}, ref) => {
  const labels = atomLabels(locale);
  const themeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeaheadRef = useRef<TypeaheadState | null>(null);
  const [isLocalHost, setIsLocalHost] = useState(false);
  const [floatingTab, setFloatingTab] = useState<'theme' | 'space' | 'font' | 'icon'>('theme');
  const [overrides, setOverrides] = useState<TokenOverrides>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = safeStorageGet(OVERRIDES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const h = window.location.hostname;
    const isDev = process.env.NODE_ENV === 'development';
    const isLocal =
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h.endsWith('.local') ||
      h.startsWith('192.168.') ||
      h.startsWith('10.');
    const isForceEnabled =
      new URLSearchParams(window.location.search).get('dev_editor') === 'true';
    setIsLocalHost(isDev || isLocal || isForceEnabled);
  }, []);

  const availableThemes = useMemo(
    () => (themesProp && themesProp.length > 0 ? themesProp : INITIAL_STUDIO_THEMES),
    [themesProp]
  );

  // Studio palette tokens (SSOT)
  const radiusTokens = useMemo(
    () => INITIAL_PALETTE_VARIABLES.filter((p) => p.category === 'radius'),
    []
  );
  const spacingTokens = useMemo(
    () =>
      INITIAL_PALETTE_VARIABLES.filter(
        (p) =>
          p.category === 'spacing' &&
          ['8px', '12px', '16px', '20px', '24px', '32px'].includes(p.value)
      ),
    []
  );

  const ssotThemeId = atomTokens.theme.activeThemeId || availableThemes[0]?.id || 'ocean-blue';

  const initialId = useMemo(() => {
    const fallback = defaultThemeId || ssotThemeId;
    if (typeof window !== 'undefined' && persistKey) {
      const saved = safeStorageGet(persistKey);
      const savedSsot = safeStorageGet(`${persistKey}:ssot`);
      if (saved && savedSsot === ssotThemeId && availableThemes.some((t) => t.id === saved)) {
        return saved;
      }
    }
    return fallback;
  }, [availableThemes, defaultThemeId, persistKey, ssotThemeId]);

  const [selectedId, setSelectedId] = useState<string>(initialId);
  const [floatingOpen, setFloatingOpen] = useState(false);
  const [stagedMode, setStagedMode] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined' && persistKey) {
      const savedMode = safeStorageGet(`${persistKey}:mode`);
      if (savedMode === 'light' || savedMode === 'dark') return savedMode;
    }
    return 'light';
  });
  const [stagedNavTheme, setStagedNavTheme] = useState<NavThemeId>(() => {
    if (typeof window !== 'undefined' && persistKey) {
      const savedNav = safeStorageGet(`${persistKey}:nav`);
      if (
        savedNav === 'default' ||
        savedNav === 'dark-sidebar' ||
        savedNav === 'accent-nav' ||
        savedNav === 'minimal'
      ) {
        return savedNav;
      }
    }
    return 'default';
  });

  const activeThemeId = value ?? selectedId;

  const currentTheme = useMemo(
    () => availableThemes.find((t) => t.id === activeThemeId) || availableThemes[0],
    [availableThemes, activeThemeId]
  );

  const updateOverrides = useCallback((patch: Partial<TokenOverrides>) => {
    setOverrides((prev) => {
      const next = { ...prev, ...patch };
      applyTokenOverridesToRoot(next);
      if (typeof window !== 'undefined') {
        safeStorageSet(OVERRIDES_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const resetOverrides = useCallback(() => {
    setOverrides({});
    if (typeof window !== 'undefined') {
      safeStorageRemove(OVERRIDES_STORAGE_KEY);
    }
    if (currentTheme) {
      applyStudioThemeToRoot(currentTheme);
      applyTokenOverridesToRoot({});
    }
  }, [currentTheme]);

  const selectTheme = useCallback(
    (nextId: string) => {
      const target = availableThemes.find((t) => t.id === nextId);
      if (!target) return;
      setSelectedId(target.id);
      setOverrides({});
      if (typeof window !== 'undefined') {
        safeStorageRemove(OVERRIDES_STORAGE_KEY);
        if (persistKey) {
          safeStorageSet(persistKey, target.id);
          safeStorageSet(`${persistKey}:ssot`, ssotThemeId);
        }
      }
      applyStudioThemeToRoot(target);
      applyTokenOverridesToRoot({});
      onThemeChange?.(target);
    },
    [availableThemes, onThemeChange, persistKey, ssotThemeId]
  );

  const selectStagedMode = useCallback(
    (mode: 'light' | 'dark') => {
      setStagedMode(mode);
      if (typeof window !== 'undefined' && persistKey) {
        safeStorageSet(`${persistKey}:mode`, mode);
      }
      applyBaseModeToRoot(mode);
    },
    [persistKey]
  );

  const selectStagedPrimary = useCallback(
    (theme: StudioTheme) => {
      setSelectedId(theme.id);
      if (typeof window !== 'undefined' && persistKey) {
        safeStorageSet(persistKey, theme.id);
        safeStorageSet(`${persistKey}:ssot`, ssotThemeId);
      }
      applyPrimaryColorToRoot(theme.colors.primary, theme.colors.primaryHover, theme.colors.primaryLight);
      onThemeChange?.(theme);
    },
    [onThemeChange, persistKey, ssotThemeId]
  );

  const selectStagedNavTheme = useCallback(
    (navTheme: NavThemeId) => {
      setStagedNavTheme(navTheme);
      if (typeof window !== 'undefined' && persistKey) {
        safeStorageSet(`${persistKey}:nav`, navTheme);
      }
      applyNavThemeToRoot(navTheme);
      onNavThemeChange?.(navTheme);
    },
    [onNavThemeChange, persistKey]
  );

  const curatedPrimaryThemes = useMemo(() => {
    const seenColors = new Set<string>();
    const list: StudioTheme[] = [];
    for (const t of availableThemes) {
      const color = (t.brandColor || t.colors.primary || '').toLowerCase();
      if (!color || seenColors.has(color)) continue;
      seenColors.add(color);
      list.push(t);
      if (list.length >= 10) break;
    }
    return list;
  }, [availableThemes]);

  useEffect(() => {
    if (variant !== 'staged') return;
    applyBaseModeToRoot(stagedMode);
    if (currentTheme) {
      applyPrimaryColorToRoot(
        currentTheme.colors.primary,
        currentTheme.colors.primaryHover,
        currentTheme.colors.primaryLight
      );
    }
    applyNavThemeToRoot(stagedNavTheme);
  }, [variant, stagedMode, stagedNavTheme, currentTheme]);

  useEffect(() => {
    if (variant === 'staged') return;
    // 프로덕션에서 숨겨지는 floating 스위처가 인라인 변수로 테마를 박으면
    // 헤더 다크 토글이 먹지 않으므로, 보일 때만 적용한다.
    if (variant === 'floating' && !allowInProduction && !isLocalHost) return;
    // 새로고침·페이지 이동으로 다시 마운트될 때, 헤더 토글로 저장된
    // 색상 모드를 기본 스튜디오 테마가 덮어쓰지 않게 한다.
    if (
      currentTheme &&
      !canApplyStudioThemeOnMount(document.documentElement.getAttribute('data-theme'), currentTheme.mode)
    ) {
      return;
    }
    if (currentTheme) {
      applyStudioThemeToRoot(currentTheme);
      applyTokenOverridesToRoot(overrides);
    }
  }, [currentTheme, overrides, variant, allowInProduction, isLocalHost]);


  // Radiogroup pattern for the pills/floating theme lists (82 themes):
  // the active theme was only a primary fill + check icon, invisible to a
  // screen reader, and every theme was its own Tab stop. One roving Tab
  // stop (the checked theme), Arrow/Home/End move focus and selection
  // together like ToggleGroup/Rating, typeahead jumps by theme name.
  const checkedThemeIndex = Math.max(
    0,
    availableThemes.findIndex((theme) => theme.id === currentTheme?.id),
  );
  const focusTheme = (index: number | null) => {
    if (index === null) return;
    selectTheme(availableThemes[index].id);
    themeRefs.current[index]?.focus();
  };
  const themeRadioProps = (theme: StudioTheme, index: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      themeRefs.current[index] = el;
    },
    role: 'radio' as const,
    'aria-checked': theme.id === currentTheme?.id,
    tabIndex: index === checkedThemeIndex ? 0 : -1,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey && !event.altKey) {
        const hit = typeaheadQuery(typeaheadRef.current, event.key, Date.now());
        if (hit) {
          typeaheadRef.current = hit.state;
          const target = typeaheadIndex(
            availableThemes.map((t) => t.name),
            availableThemes.map(() => false),
            index,
            hit.query,
          );
          if (target !== null) {
            event.preventDefault();
            focusTheme(target);
          }
          return;
        }
      }
      const next = nextNavIndex(event.key, index, availableThemes.length);
      if (next !== null) {
        event.preventDefault();
        focusTheme(next);
      }
    },
  });

  if (availableThemes.length === 0) return null;

  if (variant === 'floating') {
    if (!allowInProduction && !isLocalHost) return null;
    return (
      <div
        {...pickDataAttrs(rest)}
        ref={ref}
        data-component="theme-switcher"
        data-variable="floating"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setFloatingOpen(false);
        }}
        style={{ zIndex: 9999 }}
        className={`atom-theme-switcher${componentType ? ` atom-theme-switcher--${componentType}` : ''} atom-u-fixed atom-u-bottom-5 atom-u-right-5 atom-u-flex atom-u-flex-col atom-u-items-end atom-u-gap-2 ${className}`}
      >
        {floatingOpen && (
          <Card className="atom-u-w-80 atom-u-p-3-5 atom-u-border atom-u-border-border-strong atom-u-bg-bg-primary atom-u-space-y-3">
            <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-pb-2 atom-u-border-b atom-u-border-border-subtle">
              <span className="atom-u-text-xs atom-u-font-bold atom-u-text-text-primary atom-u-flex atom-u-items-center atom-u-gap-1-5">
                <Palette className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                <span>{label || 'AtomSystem Studio Bar'}</span>
              </span>
              <div className="atom-u-flex atom-u-items-center atom-u-gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={resetOverrides}
                  title={labels.resetTokens}
                >
                  <RotateCcw className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => setFloatingOpen(false)}
                  title={labels.close}
                >
                  <X className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
              </div>
            </div>

            <TabsList className="atom-u-w-full atom-u-grid atom-u-grid-cols-4 atom-u-gap-0-5 atom-u-p-0-5 atom-u-text-11px">
              <TabsTrigger active={floatingTab === 'theme'} onClick={() => setFloatingTab('theme')} className="atom-u-px-1-5 atom-u-py-1 atom-u-text-11px">
                {labels.themeTab}
              </TabsTrigger>
              <TabsTrigger active={floatingTab === 'space'} onClick={() => setFloatingTab('space')} className="atom-u-px-1-5 atom-u-py-1 atom-u-text-11px">
                {labels.spacingTab}
              </TabsTrigger>
              <TabsTrigger active={floatingTab === 'font'} onClick={() => setFloatingTab('font')} className="atom-u-px-1-5 atom-u-py-1 atom-u-text-11px">
                {labels.fontTab}
              </TabsTrigger>
              <TabsTrigger active={floatingTab === 'icon'} onClick={() => setFloatingTab('icon')} className="atom-u-px-1-5 atom-u-py-1 atom-u-text-11px">
                {labels.iconTab}
              </TabsTrigger>
            </TabsList>

            {/* 1. 테마 탭 */}
            <TabsContent active={floatingTab === 'theme'} className="atom-u-p-2 atom-u-border-0 atom-u-bg-transparent">
              <div role="radiogroup" aria-label={labels.selectTheme} className="atom-u-flex atom-u-flex-col atom-u-gap-1-5 atom-u-max-h-64 atom-u-overflow-y-auto">
                {availableThemes.map((theme, index) => {
                  const isActive = theme.id === currentTheme?.id;
                  return (
                    <Button
                      key={theme.id}
                      variant={isActive ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => selectTheme(theme.id)}
                      {...themeRadioProps(theme, index)}
                      className="atom-u-w-full atom-u-justify-between atom-u-px-2-5 atom-u-py-2 atom-u-h-auto"
                    >
                      <span className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-min-w-0">
                        <span
                          className="atom-u-w-3 atom-u-h-3 atom-u-rounded-full atom-u-border atom-u-border-border-strong atom-u-shrink-0"
                          style={{ backgroundColor: theme.brandColor || theme.colors.primary }}
                          aria-hidden="true"
                        />
                        <span className="atom-u-truncate atom-u-text-xs">{theme.name}</span>
                      </span>
                      <span className="atom-u-text-11px atom-u-opacity-80 atom-u-shrink-0">
                        {isActive ? <span aria-hidden="true">✓</span> : theme.mode}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </TabsContent>

            {/* 2. 간격 & 곡률 토큰 탭 */}
            <TabsContent active={floatingTab === 'space'} className="atom-u-p-2 atom-u-border-0 atom-u-bg-transparent atom-u-space-y-3">
              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary atom-u-flex atom-u-items-center atom-u-gap-1">
                  <Maximize2 className="atom-u-w-3 atom-u-h-3" />
                  <span>{labels.radiusLabel}</span>
                </div>
                <NativeSelect
                  value={overrides.radius || currentTheme?.borderRadius || '8px'}
                  onChange={(e) => updateOverrides({ radius: e.target.value })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  {radiusTokens.map((r) => (
                    <option key={r.id} value={r.value}>
                      {r.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary">
                  {labels.layoutGutter}
                </div>
                <NativeSelect
                  value={overrides.spacing || '16px'}
                  onChange={(e) => updateOverrides({ spacing: e.target.value })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  {spacingTokens.map((s) => (
                    <option key={s.id} value={s.value}>
                      {s.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </TabsContent>

            {/* 4. 글씨(타이포그래피) 토큰 탭 */}
            <TabsContent active={floatingTab === 'font'} className="atom-u-p-2 atom-u-border-0 atom-u-bg-transparent atom-u-space-y-3">
              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary atom-u-flex atom-u-items-center atom-u-gap-1">
                  <Type className="atom-u-w-3 atom-u-h-3" />
                  <span>{labels.fontFamily}</span>
                </div>
                <NativeSelect
                  value={overrides.fontFamily || STUDIO_FONT_OPTIONS[0].value}
                  onChange={(e) => {
                    const found = STUDIO_FONT_OPTIONS.find((f) => f.value === e.target.value);
                    updateOverrides({ fontFamily: e.target.value, fontCdnUrl: found?.cdnUrl });
                  }}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  {STUDIO_FONT_OPTIONS.map((f, i) => (
                    <option key={f.label} value={f.value}>
                      {i === 0 ? `${f.label} ${labels.fontDefaultSuffix}` : f.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary">
                  {labels.baseFontSize}
                </div>
                <NativeSelect
                  value={overrides.fontSize || '16px'}
                  onChange={(e) => updateOverrides({ fontSize: e.target.value })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  {['14px', '15px', '16px', '17px', '18px'].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </TabsContent>

            {/* 5. 아이콘 토큰 탭 */}
            <TabsContent active={floatingTab === 'icon'} className="atom-u-p-2 atom-u-border-0 atom-u-bg-transparent atom-u-space-y-3">
              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary atom-u-flex atom-u-items-center atom-u-gap-1">
                  <Sparkles className="atom-u-w-3 atom-u-h-3" />
                  <span>{labels.iconSize}</span>
                </div>
                <NativeSelect
                  value={overrides.iconSize || ''}
                  onChange={(e) => updateOverrides({ iconSize: e.target.value || undefined })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  <option value="">{labels.defaultPerComponent}</option>
                  <option value="14px">Small (14px)</option>
                  <option value="16px">Medium (16px)</option>
                  <option value="18px">Large (18px)</option>
                  <option value="20px">XLarge (20px)</option>
                </NativeSelect>
              </div>

              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary">
                  {labels.iconStroke}
                </div>
                <NativeSelect
                  value={overrides.iconStroke || ''}
                  onChange={(e) => updateOverrides({ iconStroke: e.target.value || undefined })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  <option value="">{labels.defaultStroke}</option>
                  <option value="1.5">Thin (1.5)</option>
                  <option value="1.75">Regular (1.75)</option>
                  <option value="2">Medium (2)</option>
                  <option value="2.5">Bold (2.5)</option>
                </NativeSelect>
              </div>

              <div className="atom-u-space-y-1">
                <div className="atom-u-text-11px atom-u-font-semibold atom-u-text-text-secondary">
                  {labels.iconColor}
                </div>
                <NativeSelect
                  value={overrides.iconColor || ''}
                  onChange={(e) => updateOverrides({ iconColor: e.target.value || undefined })}
                  className="atom-u-h-8 atom-u-text-xs"
                >
                  <option value="">{labels.defaultInherit}</option>
                  <option value="var(--accent-primary)">{labels.brandAccent}</option>
                  <option value="var(--text-primary)">{labels.textPrimaryLabel}</option>
                  <option value="var(--text-secondary)">{labels.textSecondaryLabel}</option>
                </NativeSelect>
              </div>
            </TabsContent>
          </Card>
        )}

        <Button
          variant="primary"
          size={size === 'lg' ? 'lg' : 'md'}
          onClick={() => setFloatingOpen((prev) => !prev)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setFloatingOpen(false);
          }}
          aria-label={labels.themeEditor}
          aria-expanded={floatingOpen}
          className="atom-u-rounded-full atom-u-gap-2"
        >
          <Palette className="atom-u-w-4 atom-u-h-4" />
          <span className="atom-u-text-xs atom-u-font-semibold">{currentTheme?.name || 'Theme'}</span>
        </Button>
      </div>
    );
  }

  if (variant === 'staged') {
    const btnSize = size === 'lg' ? 'md' : 'sm';
    const navOptions: Array<{ id: NavThemeId; label: string }> = [
      { id: 'default', label: '기본 (배경 연동)' },
      { id: 'dark-sidebar', label: '다크 사이드바' },
      { id: 'accent-nav', label: '브랜드 강조' },
      { id: 'minimal', label: '미니멀 플랫' },
    ];

    return (
      <div
        {...pickDataAttrs(rest)}
        ref={ref}
        data-component="theme-switcher"
        data-variable="staged"
        className={`atom-theme-switcher atom-theme-switcher--staged atom-u-space-y-5 ${className}`}
      >
        <div className="atom-u-space-y-2">
          <div className="atom-u-text-xs atom-u-font-semibold atom-u-text-text-primary">
            1. 화이트 / 블랙
          </div>
          <div role="radiogroup" aria-label="화이트 블랙 모드" className="atom-u-flex atom-u-flex-wrap atom-u-gap-2">
            <Button
              variant={stagedMode === 'light' ? 'primary' : 'outline'}
              size={btnSize}
              role="radio"
              aria-checked={stagedMode === 'light'}
              onClick={() => selectStagedMode('light')}
              className="atom-u-gap-1-5"
            >
              <Sun className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>화이트</span>
              {stagedMode === 'light' && <Check className="atom-u-w-3 atom-u-h-3" />}
            </Button>
            <Button
              variant={stagedMode === 'dark' ? 'primary' : 'outline'}
              size={btnSize}
              role="radio"
              aria-checked={stagedMode === 'dark'}
              onClick={() => selectStagedMode('dark')}
              className="atom-u-gap-1-5"
            >
              <Moon className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>블랙</span>
              {stagedMode === 'dark' && <Check className="atom-u-w-3 atom-u-h-3" />}
            </Button>
          </div>
        </div>

        <div className="atom-u-space-y-2">
          <div className="atom-u-text-xs atom-u-font-semibold atom-u-text-text-primary">
            2. 메인 색상 변경
          </div>
          <div role="radiogroup" aria-label="메인 색상 변경" className="atom-u-flex atom-u-flex-wrap atom-u-gap-2">
            {curatedPrimaryThemes.map((theme) => {
              const isActive = theme.id === currentTheme?.id;
              return (
                <Button
                  key={theme.id}
                  variant={isActive ? 'primary' : 'outline'}
                  size={btnSize}
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => selectStagedPrimary(theme)}
                  className="atom-u-gap-1-5"
                >
                  <span
                    className="atom-u-w-2-5 atom-u-h-2-5 atom-u-rounded-full atom-u-border atom-u-border-border-strong atom-u-shrink-0"
                    style={{ backgroundColor: theme.brandColor || theme.colors.primary }}
                    aria-hidden="true"
                  />
                  <span>{theme.name}</span>
                  {isActive && <Check className="atom-u-w-3 atom-u-h-3" />}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="atom-u-space-y-2">
          <div className="atom-u-text-xs atom-u-font-semibold atom-u-text-text-primary">
            3. 네비게이션 테마 설정
          </div>
          <div role="radiogroup" aria-label="네비게이션 테마 설정" className="atom-u-flex atom-u-flex-wrap atom-u-gap-2">
            {navOptions.map((opt) => {
              const isActive = stagedNavTheme === opt.id;
              return (
                <Button
                  key={opt.id}
                  variant={isActive ? 'primary' : 'outline'}
                  size={btnSize}
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => selectStagedNavTheme(opt.id)}
                  className="atom-u-gap-1-5"
                >
                  <span>{opt.label}</span>
                  {isActive && <Check className="atom-u-w-3 atom-u-h-3" />}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'pills') {
    const btnSize = size === 'lg' ? 'md' : 'sm';
    return (
      <div
        {...pickDataAttrs(rest)}
        ref={ref}
        data-component="theme-switcher"
        data-variable="pills"
        className={`atom-theme-switcher${componentType ? ` atom-theme-switcher--${componentType}` : ''} atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-2 ${className}`}
      >
        {label && (
          <span className="atom-u-text-xs atom-u-font-medium atom-u-text-text-secondary atom-u-me-1">{label}</span>
        )}
        <div role="radiogroup" aria-label={label || labels.selectTheme} className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-2">
        {availableThemes.map((theme, index) => {
          const isActive = theme.id === currentTheme?.id;
          return (
            <Button
              key={theme.id}
              variant={isActive ? 'primary' : 'outline'}
              size={btnSize}
              onClick={() => selectTheme(theme.id)}
              {...themeRadioProps(theme, index)}
              className="atom-u-gap-1-5"
            >
              <span
                className="atom-u-w-2-5 atom-u-h-2-5 atom-u-rounded-full atom-u-border atom-u-border-border-strong atom-u-shrink-0"
                style={{ backgroundColor: theme.brandColor || theme.colors.primary }}
                aria-hidden="true"
              />
              <span>{theme.name}</span>
              {isActive && <Check className="atom-u-w-3 atom-u-h-3" />}
            </Button>
          );
        })}
        </div>
      </div>
    );
  }

  const selectSizeClass =
    size === 'sm' ? 'atom-u-h-8 atom-u-text-xs' : size === 'lg' ? 'atom-u-h-11 atom-u-text-sm' : 'atom-u-h-9 atom-u-text-xs atom-u-sm-text-sm';

  return (
    <div
      {...pickDataAttrs(rest)}
      ref={ref}
      data-component="theme-switcher"
      data-variable={variant}
      className={`atom-theme-switcher${componentType ? ` atom-theme-switcher--${componentType}` : ''} atom-u-inline-flex atom-u-items-center atom-u-gap-2 ${className}`}
    >
      {label && (
        <span className="atom-u-text-xs atom-u-font-medium atom-u-text-text-secondary atom-u-whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="atom-u-inline-flex atom-u-items-center atom-u-gap-1-5">
        <Palette className="atom-u-w-4 atom-u-h-4 atom-u-text-accent-primary atom-u-shrink-0" aria-hidden="true" />
        <NativeSelect
          value={currentTheme?.id || ''}
          onChange={(e) => selectTheme(e.target.value)}
          aria-label={label || labels.selectTheme}
          className={`atom-u-w-auto atom-u-min-w-160px ${selectSizeClass}`}
        >
          {availableThemes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.name} ({theme.mode})
            </option>
          ))}
        </NativeSelect>
      </div>
      {variant === 'dropdown' && showModeBadge && currentTheme && (
        <Badge variant="neutral" className="atom-u-inline-flex atom-u-items-center atom-u-gap-1 atom-u-shrink-0">
          {currentTheme.mode === 'dark' ? (
            <Moon className="atom-u-w-3 atom-u-h-3" />
          ) : (
            <Sun className="atom-u-w-3 atom-u-h-3" />
          )}
          <span>{currentTheme.mode}</span>
        </Badge>
      )}
    </div>
  );
});

ThemeSwitcher.displayName = 'ThemeSwitcher';
