'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import {
  INITIAL_STUDIO_THEMES,
  studioThemeToThemeConfig,
  type StudioTheme,
  type ThemeCategory,
} from '@/lib/data/themeData';
import { exportToCSS, exportToTokensJson } from '@/lib/services/themeEngine';
import { onPrimaryColor } from '@/lib/services/onPrimary';
import { Badge, Button, Input, Nav, NavItem, NavLink } from '@/components/ui';

const CATEGORIES: ThemeCategory[] = ['all', 'fintech', 'lifestyle', 'developer', 'dark', 'minimal'];

type ThemeModeFilter = 'all' | 'light' | 'dark';
const MODES: ThemeModeFilter[] = ['all', 'light', 'dark'];

function downloadThemeFile(theme: StudioTheme, kind: 'tokens' | 'css') {
  const config = studioThemeToThemeConfig(theme);
  const content = kind === 'tokens' ? exportToTokensJson(config) : exportToCSS(config);
  const blob = new Blob([content], {
    type: kind === 'tokens' ? 'application/json' : 'text/css',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = kind === 'tokens' ? `${theme.id}.tokens.json` : `${theme.id}.atom-ui.css`;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** Mini app preview painted with the theme's own token values, so a card
 * shows the real surface/text/primary combination before applying it. */
function ThemePreview({ theme, sampleTitle, sampleBody, sampleAction }: {
  theme: StudioTheme;
  sampleTitle: string;
  sampleBody: string;
  sampleAction: string;
}) {
  const c = theme.colors;
  return (
    <div
      className="p-4 border-b"
      style={{
        backgroundColor: c.bgPrimary,
        borderColor: c.borderSubtle,
        fontFamily: theme.fontFamily,
      }}
    >
      <div
        className="p-3 border"
        style={{
          backgroundColor: c.bgSecondary,
          borderColor: c.borderSubtle,
          borderRadius: theme.borderRadius,
        }}
      >
        <p className="text-sm font-semibold" style={{ color: c.textPrimary }}>
          {sampleTitle}
        </p>
        <p className="text-xs mt-1 leading-relaxed" style={{ color: c.textSecondary }}>
          {sampleBody}
        </p>
        <div className="flex items-center gap-2 mt-3">
          <span
            data-primary-action={theme.id}
            className="text-xs font-semibold px-3 py-1.5"
            style={{
              backgroundColor: c.primary,
              // WCAG relative-luminance pick (white vs near-black), never
              // the page background: light primaries need dark text.
              color: onPrimaryColor(c.primary),
              borderRadius: theme.borderRadius,
            }}
          >
            {sampleAction}
          </span>
          <span
            className="text-xs px-3 py-1.5 border"
            style={{
              color: c.textSecondary,
              borderColor: c.borderStrong,
              borderRadius: theme.borderRadius,
            }}
          >
            {theme.mode}
          </span>
        </div>
      </div>
      <div className="flex gap-1.5 mt-3" aria-hidden="true">
        {[c.primary, c.bgSecondary, c.textPrimary, c.textSecondary, c.borderStrong, c.statusSuccess, c.statusWarning, c.statusDanger].map(
          (value, index) => (
            <span
              key={index}
              className="w-5 h-5 border"
              style={{ backgroundColor: value, borderColor: c.borderSubtle, borderRadius: theme.borderRadius }}
            />
          ),
        )}
      </div>
    </div>
  );
}

export function ThemeGallery() {
  const { t } = useI18n();
  const { applyFullTheme, resetTheme } = useThemeEditor();
  const [category, setCategory] = useState<ThemeCategory>('all');
  const [mode, setMode] = useState<ThemeModeFilter>('all');
  const [query, setQuery] = useState('');
  const [appliedId, setAppliedId] = useState<string | null>(null);
  // Header Cmd+K links here as /themes?q=<id>; start filtered to it.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setQuery(q);
  }, []);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visibleThemes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INITIAL_STUDIO_THEMES.filter((theme) => {
      if (category !== 'all' && theme.category !== category) return false;
      if (mode !== 'all' && theme.mode !== mode) return false;
      if (!q) return true;
      return (
        theme.id.includes(q) ||
        theme.name.toLowerCase().includes(q) ||
        theme.category.includes(q) ||
        theme.mode.includes(q)
      );
    });
  }, [category, mode, query]);

  const applyTheme = (theme: StudioTheme) => {
    applyFullTheme(studioThemeToThemeConfig(theme));
    setAppliedId(theme.id);
  };

  const resetApplied = () => {
    resetTheme();
    setAppliedId(null);
  };

  const copySetCommand = async (theme: StudioTheme) => {
    try {
      await navigator.clipboard.writeText(`npx atomsystem theme --set=${theme.id}`);
    } catch {
      return;
    }
    setCopiedId(theme.id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section id="theme-gallery" data-testid="theme-gallery" className="w-full min-w-0">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary) mb-2">
          {t('themes.title')}
        </h1>
        <p className="text-sm text-(--text-secondary) max-w-2xl leading-relaxed">
          {t('themes.description').replace('{count}', String(INITIAL_STUDIO_THEMES.length))}
        </p>
        {appliedId ? (
          <div className="flex flex-wrap items-center gap-3 mt-4" role="status">
            <Badge variant="success">
              {t('themes.applied').replace('{name}', appliedId)}
            </Badge>
            <Button variant="secondary" componentType="outline" size="sm" onClick={resetApplied} className="flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              {t('themes.reset')}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-y border-(--border-subtle) py-3 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
        <Nav variant="pills" size="sm" aria-label={t('themes.categoryLabel')}>
          {CATEGORIES.map((id) => {
            const count =
              id === 'all'
                ? INITIAL_STUDIO_THEMES.length
                : INITIAL_STUDIO_THEMES.filter((theme) => theme.category === id).length;
            return (
              <NavItem key={id}>
                <NavLink asButton active={category === id} onClick={() => setCategory(id)}>
                  {t(`themes.categories.${id}`)}
                  <span className="ml-1 font-mono text-xs opacity-60">({count})</span>
                </NavLink>
              </NavItem>
            );
          })}
        </Nav>
        <div data-testid="theme-mode-filter">
          <Nav variant="pills" size="sm" aria-label={t('themes.modeLabel')}>
            {MODES.map((id) => {
              const count =
                id === 'all'
                  ? INITIAL_STUDIO_THEMES.length
                  : INITIAL_STUDIO_THEMES.filter((theme) => theme.mode === id).length;
              return (
                <NavItem key={id}>
                  <NavLink
                    asButton
                    active={mode === id}
                    data-mode={id}
                    aria-pressed={mode === id}
                    onClick={() => setMode(id)}
                  >
                    {t(`themes.modes.${id}`)}
                    <span className="ml-1 font-mono text-xs opacity-60">({count})</span>
                  </NavLink>
                </NavItem>
              );
            })}
          </Nav>
        </div>
        </div>
        <div className="shrink-0">
          <Input
            data-testid="theme-gallery-search"
            type="text"
            leftIcon={<Search className="w-3.5 h-3.5 text-(--text-secondary)" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('themes.searchPlaceholder')}
            aria-label={t('themes.searchPlaceholder')}
            className="w-full sm:w-64 text-xs py-1.5 h-auto"
          />
        </div>
      </div>

      <p className="text-xs text-(--text-secondary) mb-4" role="status">
        {t('themes.showing').replace('{count}', String(visibleThemes.length))}
      </p>

      {visibleThemes.length === 0 ? (
        <div className="py-16 text-center rounded-(--radius) border border-dashed border-(--border-subtle)">
          <p className="text-sm font-semibold text-(--text-primary)">{t('themes.emptyTitle')}</p>
          <p className="text-xs text-(--text-secondary) mt-1">{t('themes.emptyDescription')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleThemes.map((theme) => (
            <article
              key={theme.id}
              data-theme-preview={theme.id}
              data-theme-mode={theme.mode}
              className="flex flex-col min-w-0 border border-(--border-subtle) rounded-(--radius) bg-(--bg-primary) overflow-hidden"
            >
              <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-(--border-subtle)">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-(--text-primary) truncate">{theme.name}</p>
                  <p className="font-mono text-xs text-(--text-secondary) truncate">{theme.id}</p>
                </div>
                <Badge className="shrink-0 whitespace-nowrap">{t(`themes.categories.${theme.category}`)}</Badge>
              </header>
              <ThemePreview
                theme={theme}
                sampleTitle={t('themes.sampleTitle')}
                sampleBody={t('themes.sampleBody')}
                sampleAction={t('themes.sampleAction')}
              />
              <p className="px-4 pt-3 text-xs text-(--text-secondary) leading-relaxed line-clamp-2">
                {theme.description}
              </p>
              <footer className="flex flex-col gap-2 px-4 py-3 mt-auto">
                <code className="font-mono text-xs text-(--text-secondary) break-all">
                  npx atomsystem theme --set={theme.id}
                </code>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={appliedId === theme.id ? 'secondary' : 'primary'}
                    componentType={appliedId === theme.id ? 'outline' : undefined}
                    size="sm"
                    onClick={() => applyTheme(theme)}
                    aria-label={t('themes.applyLabel').replace('{name}', theme.name)}
                  >
                    {appliedId === theme.id ? t('themes.appliedButton') : t('themes.apply')}
                  </Button>
                  <Button
                    variant="secondary"
                    componentType="outline"
                    size="sm"
                    onClick={() => copySetCommand(theme)}
                    aria-label={t('themes.copyLabel').replace('{name}', theme.name)}
                    className="flex items-center gap-1.5"
                  >
                    {copiedId === theme.id ? (
                      <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === theme.id ? t('themes.copied') : t('themes.copy')}
                  </Button>
                  <Button
                    variant="secondary"
                    componentType="ghost"
                    size="sm"
                    onClick={() => downloadThemeFile(theme, 'tokens')}
                    aria-label={t('themes.downloadTokensLabel').replace('{name}', theme.name)}
                    className="flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    tokens.json
                  </Button>
                  <Button
                    variant="secondary"
                    componentType="ghost"
                    size="sm"
                    onClick={() => downloadThemeFile(theme, 'css')}
                    aria-label={t('themes.downloadCssLabel').replace('{name}', theme.name)}
                    className="flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    atom-ui.css
                  </Button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
