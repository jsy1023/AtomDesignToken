'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Badge, Button, Input } from '@/components/ui';
import {
  onFillColor,
  slotContrasts,
  type ThemeMode,
  type ThemeSlotKey,
} from '@/lib/services/themeBuilder';

export interface ThemePreviewPaneProps {
  colors: Record<ThemeSlotKey, string>;
  borderRadius: string;
  fontFamily?: string;
  previewMode: ThemeMode;
  onPreviewModeChange: (mode: ThemeMode) => void;
  mobileWidth: boolean;
  onMobileWidthChange: (mobile: boolean) => void;
  highlightContrast: boolean;
  onHighlightContrastChange: (highlight: boolean) => void;
}

/**
 * Right pane of the theme builder: a real app composition (navbar, sidebar,
 * KPI cards, form, buttons, badge, alert, table rows) rendered with the
 * draft slot colors so every edit is visible in context. Light/Dark and
 * mobile-width toggles only change this preview, never the draft.
 */
export function ThemePreviewPane({
  colors,
  borderRadius,
  fontFamily,
  previewMode,
  onPreviewModeChange,
  mobileWidth,
  onMobileWidthChange,
  highlightContrast,
  onHighlightContrastChange,
}: ThemePreviewPaneProps) {
  const t = useTranslations('studioPage');
  const contrasts = slotContrasts(colors);
  const failing = new Set(
    contrasts.filter((c) => !c.pass).map((c) => c.slot)
  );
  const failOutline = (slot: ThemeSlotKey): React.CSSProperties =>
    highlightContrast && failing.has(slot)
      ? { outline: `2px solid ${colors.statusDanger}`, outlineOffset: '2px' }
      : {};

  const surface: React.CSSProperties = {
    backgroundColor: colors.bgPrimary,
    color: colors.textPrimary,
    borderColor: colors.borderSubtle,
    borderRadius,
    fontFamily,
  };
  const mutedText: React.CSSProperties = { color: colors.textMuted };
  const secondaryText: React.CSSProperties = { color: colors.textSecondary };

  return (
    <section
      aria-label={t('themePreviewTitle')}
      className="flex-1 min-w-0 flex flex-col min-h-0 bg-(--bg-secondary)/30"
    >
      <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-primary)">
        <span className="text-xs font-bold text-(--text-primary)">
          {t('themePreviewTitle')}
        </span>
        <div className="flex items-center gap-1 ml-auto" role="group" aria-label={t('themeMode')}>
          <Button
            variant={previewMode === 'light' && !mobileWidth ? 'primary' : 'ghost'}
            size="sm"
            className="text-xs h-7 px-2.5"
            onClick={() => {
              onPreviewModeChange('light');
              onMobileWidthChange(false);
            }}
          >
            {t('themeLight')}
          </Button>
          <Button
            variant={previewMode === 'dark' && !mobileWidth ? 'primary' : 'ghost'}
            size="sm"
            className="text-xs h-7 px-2.5"
            onClick={() => {
              onPreviewModeChange('dark');
              onMobileWidthChange(false);
            }}
          >
            {t('themeDark')}
          </Button>
          <Button
            variant={mobileWidth ? 'primary' : 'ghost'}
            size="sm"
            className="text-xs h-7 px-2.5"
            onClick={() => onMobileWidthChange(true)}
          >
            {t('themePreviewMobile')}
          </Button>
        </div>
        <Button
          variant={highlightContrast ? 'primary' : 'secondary'}
          size="sm"
          className="text-xs h-7 px-2.5"
          aria-pressed={highlightContrast}
          onClick={() => onHighlightContrastChange(!highlightContrast)}
        >
          {t('themeContrastHighlight')}
        </Button>
        <Badge variant={failing.size === 0 ? 'success' : 'destructive'} className="text-xs">
          {failing.size === 0
            ? t('themeContrastAllPass')
            : t('themeContrastFailCount', { count: failing.size })}
        </Badge>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto studio-scrollbar p-4">
        <div
          data-testid="theme-builder-preview"
          className={`border overflow-hidden mx-auto w-full ${mobileWidth ? 'max-w-sm' : 'max-w-3xl'}`}
          style={surface}
        >
          {/* Navbar */}
          <div
            className="flex items-center gap-3 px-4 py-3 border-b"
            style={{ borderColor: colors.borderSubtle, backgroundColor: colors.bgSecondary }}
          >
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: colors.primary, ...failOutline('primary') }}
            />
            <span className="text-sm font-bold">Workspace</span>
            <span className="text-xs" style={secondaryText}>
              Dashboard
            </span>
            <span className="text-xs" style={mutedText}>
              Settings
            </span>
            <span
              className="ml-auto text-xs font-semibold px-2 py-0.5"
              style={{
                backgroundColor: colors.primaryLight,
                color: colors.primary,
                borderRadius,
                ...failOutline('primaryLight'),
              }}
            >
              LIVE
            </span>
          </div>

          <div className={`flex ${mobileWidth ? 'flex-col' : 'flex-col xl:flex-row'}`}>
            {/* Sidebar */}
            <div
              className={`shrink-0 p-3 flex flex-col gap-1.5 border-b xl:border-b-0 ${mobileWidth ? 'w-full' : 'w-full xl:w-40 xl:border-r'}`}
              style={{
                backgroundColor: colors.bgSecondary,
                borderColor: colors.borderSubtle,
                ...failOutline('bgSecondary'),
              }}
            >
              <span
                className="px-2.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: colors.primary,
                  color: onFillColor(colors.primary),
                  borderRadius,
                }}
              >
                Dashboard
              </span>
              <span className="px-2.5 py-1 text-xs" style={secondaryText}>
                Components
              </span>
              <span className="px-2.5 py-1 text-xs" style={{ ...mutedText, ...failOutline('textMuted') }}>
                Tokens
              </span>
              <span className="px-2.5 py-1 text-xs" style={secondaryText}>
                Themes
              </span>
            </div>

            {/* Main */}
            <div className="flex-1 min-w-0 p-4 flex flex-col gap-4">
              <div>
                <p className="text-sm font-bold" style={failOutline('textPrimary')}>
                  Overview
                </p>
                <p className="text-xs mt-0.5" style={{ ...secondaryText, ...failOutline('textSecondary') }}>
                  Brand color, radius, and surfaces update instantly.
                </p>
              </div>

              {/* KPI cards */}
              <div className={`grid gap-3 ${mobileWidth ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
                {[
                  { label: 'Revenue', value: '128,000', slot: 'statusSuccess' as ThemeSlotKey },
                  { label: 'Active users', value: '4,096', slot: 'primary' as ThemeSlotKey },
                  { label: 'Warnings', value: '3', slot: 'statusWarning' as ThemeSlotKey },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="border p-3"
                    style={{
                      borderColor: colors.borderSubtle,
                      backgroundColor: colors.bgSecondary,
                      borderRadius,
                    }}
                  >
                    <p className="text-xs" style={mutedText}>
                      {kpi.label}
                    </p>
                    <p className="text-base font-bold mt-1">{kpi.value}</p>
                    <p
                      className="text-xs font-semibold mt-0.5"
                      style={{ color: colors[kpi.slot], ...failOutline(kpi.slot) }}
                    >
                      +12.4%
                    </p>
                  </div>
                ))}
              </div>

              {/* Form + buttons */}
              <div className="flex flex-col gap-2.5">
                <Input
                  type="text"
                  defaultValue="design@atomground.com"
                  aria-label="Email"
                  className="text-xs"
                  style={{
                    backgroundColor: colors.bgPrimary,
                    color: colors.textPrimary,
                    borderColor: colors.borderStrong,
                    borderRadius,
                    ...failOutline('borderStrong'),
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    className="text-xs"
                    style={{
                      backgroundColor: colors.primary,
                      color: onFillColor(colors.primary),
                      borderRadius,
                      ...failOutline('primary'),
                    }}
                  >
                    Primary
                  </Button>
                  <Button
                    size="sm"
                    className="text-xs"
                    style={{
                      backgroundColor: colors.secondary,
                      color: colors.textPrimary,
                      borderRadius,
                      ...failOutline('secondary'),
                    }}
                  >
                    Secondary
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    style={{
                      borderColor: colors.borderStrong,
                      color: colors.textPrimary,
                      borderRadius,
                    }}
                  >
                    Outline
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    style={{ color: colors.primary, borderRadius }}
                  >
                    Ghost
                  </Button>
                  <span
                    className="text-xs font-semibold px-2 py-0.5"
                    style={{
                      backgroundColor: colors.statusSuccess,
                      color: onFillColor(colors.statusSuccess),
                      borderRadius,
                      ...failOutline('statusSuccess'),
                    }}
                  >
                    Success
                  </span>
                </div>
              </div>

              {/* Alert */}
              <div
                role="alert"
                className="border px-3 py-2.5 text-xs"
                style={{
                  borderColor: colors.statusDanger,
                  color: colors.statusDanger,
                  backgroundColor: colors.bgSecondary,
                  borderRadius,
                  ...failOutline('statusDanger'),
                }}
              >
                <span className="font-bold">Alert</span>
                <span style={secondaryText}> — contrast pairs are checked live.</span>
              </div>

              {/* Table rows */}
              <div
                className="border overflow-hidden"
                style={{ borderColor: colors.borderSubtle, borderRadius }}
              >
                {[
                  ['Button', 'solid', 'AA'],
                  ['Card', 'outlined', 'AA'],
                  ['Input', 'filled', 'AA'],
                ].map((row, index) => (
                  <div
                    key={row[0]}
                    className="grid grid-cols-3 gap-2 px-3 py-2 text-xs"
                    style={{
                      backgroundColor: index % 2 === 0 ? colors.bgPrimary : colors.bgSecondary,
                      borderTop: index === 0 ? undefined : `1px solid ${colors.borderSubtle}`,
                    }}
                  >
                    <span className="font-semibold">{row[0]}</span>
                    <span style={secondaryText}>{row[1]}</span>
                    <span className="font-mono" style={{ color: colors.statusSuccess }}>
                      {row[2]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
