'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Badge, Button, NativeSelect } from '@/components/ui';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import { onPrimaryColor } from '@/lib/services/onPrimary';
import { StudioTheme } from '@/lib/data/themeData';
import { getComponentTypes, StudioComponentDefinition } from '@/lib/data/studioData';
import { QUICK_BRAND_SWATCHES, QuickBrandSwatch, RADIUS_OPTIONS } from './themeManagerConstants';
import {
  Check,
  Copy,
  Edit2,
  Layers,
  Moon,
  Download,
  Save,
  Sliders,
  Sun,
  Trash2,
} from 'lucide-react';

export interface ThemeWorkbenchProps {
  isKo: boolean;
  locale: string;
  activeTheme: StudioTheme;
  isSavedDefault: boolean;
  isSavingProject: boolean;
  onSaveToProject: () => void;
  onToggleActiveMode: () => void;
  onEditTheme: () => void;
  onDuplicateTheme: () => void;
  onExportTheme?: () => void;
  canDeleteTheme: boolean;
  onDeleteTheme: (themeId: string) => void;
  onQuickBrandColor: (swatch: QuickBrandSwatch) => void;
  onQuickPatchActiveTheme: (patch: Partial<StudioTheme>) => void;
  configurableComponents: StudioComponentDefinition[];
  onQuickComponentType: (compId: string, typeId: string) => void;
  resolvedSidebarPreview: { bg?: string; text?: string; border?: string };
}

// Right pane of StudioThemeManager: active-theme header/actions, instant
// brand/radius controls, per-component type matrix, and live preview
// (1219 Task 5 split; markup moved verbatim).
export function ThemeWorkbench({
  isKo,
  locale,
  activeTheme,
  isSavedDefault,
  isSavingProject,
  onSaveToProject,
  onToggleActiveMode,
  onEditTheme,
  onDuplicateTheme,
  onExportTheme,
  canDeleteTheme,
  onDeleteTheme,
  onQuickBrandColor,
  onQuickPatchActiveTheme,
  configurableComponents,
  onQuickComponentType,
  resolvedSidebarPreview,
}: ThemeWorkbenchProps) {
  const t = useTranslations('studioPage');
  const handleSaveToProject = onSaveToProject;
  const handleToggleActiveMode = onToggleActiveMode;
  const handleQuickBrandColor = onQuickBrandColor;
  const handleQuickPatchActiveTheme = onQuickPatchActiveTheme;
  const handleQuickComponentType = onQuickComponentType;
  return (
    <section className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto studio-scrollbar bg-(--bg-secondary)/20">
      <div className="max-w-4xl mx-auto p-5 sm:p-7 space-y-6">
        {/* Active Theme Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-(--border-subtle)">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 border border-(--border-subtle)"
                style={{ backgroundColor: activeTheme.colors.primary }}
              />
              <h1 className="text-lg font-bold tracking-tight text-(--text-primary) truncate">
                {formatLocaleText(activeTheme.name, locale)}
              </h1>
              <Badge variant="neutral" className="font-mono uppercase text-xs">
                {activeTheme.mode}
              </Badge>
              <Badge
                variant={isSavedDefault ? 'success' : 'warning'}
                className="text-xs"
              >
                {isSavedDefault ? t('themeSavedDefault') : t('themePreviewUnsaved')}
              </Badge>
            </div>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {activeTheme.description}
            </p>
            {!isSavedDefault && (
              <p className="text-xs text-(--text-muted)">{t('themeClickPreviewNote')}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <Button
              variant={isSavedDefault ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => void handleSaveToProject()}
              disabled={isSavingProject || isSavedDefault}
              className="text-xs h-8 px-3 font-semibold"
            >
              {isSavedDefault ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5 text-(--atom-color-success)" />
                  <span>{isKo ? '기본 테마 적용됨' : 'Applied Default'}</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  <span>
                    {isSavingProject
                      ? isKo
                        ? '저장 중...'
                        : 'Saving...'
                      : t('themeSaveAsDefault')}
                  </span>
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleToggleActiveMode}
              className="text-xs h-8 px-2.5"
            >
              {activeTheme.mode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 mr-1.5 text-(--atom-color-warning)" />
                  <span>{isKo ? '라이트로 전환' : 'Light'}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 mr-1.5 text-(--accent-primary)" />
                  <span>{isKo ? '다크로 전환' : 'Dark'}</span>
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onEditTheme}
              className="text-xs h-8 px-2.5"
            >
              <Edit2 className="w-3.5 h-3.5 mr-1.5 text-(--accent-primary)" />
              <span>{isKo ? '토큰 수정' : 'Edit Tokens'}</span>
            </Button>
            {onExportTheme && (
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                onClick={onExportTheme}
                title={t('themeExportJson')}
                aria-label={t('themeExportJson')}
              >
                <Download className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={onDuplicateTheme}
              title={isKo ? '테마 복제' : 'Duplicate Theme'}
            >
              <Copy className="w-3.5 h-3.5" />
            </Button>
            {canDeleteTheme && (
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                onClick={() => onDeleteTheme(activeTheme.id)}
                title={isKo ? '테마 삭제' : 'Delete Theme'}
                className="hover:text-(--atom-color-destructive)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Section 1: Instant Brand Color & Border Radius (No Modal Needed) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-(--border-subtle)">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-(--text-primary) flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-(--accent-primary)" />
                <span>{isKo ? '브랜드 포인트 컬러' : 'Brand Accent Color'}</span>
              </span>
              <span className="text-xs font-mono text-(--text-muted)">
                {activeTheme.colors.primary}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {QUICK_BRAND_SWATCHES.map((sw) => {
                const isSelected =
                  activeTheme.colors.primary.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <Button
                    key={sw.name}
                    variant={isSelected ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => handleQuickBrandColor(sw)}
                    className={`h-8 px-2.5 gap-1.5 text-xs ${
                      isSelected ? 'border-(--accent-primary) ring-1 ring-(--accent-primary)/30' : ''
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span>{sw.name}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-(--text-primary)">
                {isKo ? '모서리 곡률 (Radius)' : 'Corner Radius'}
              </span>
              <span className="text-xs font-mono text-(--text-muted)">
                {activeTheme.borderRadius}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {RADIUS_OPTIONS.map((opt) => {
                const isSelected = activeTheme.borderRadius === opt.value;
                return (
                  <Button
                    key={opt.value}
                    variant={isSelected ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => handleQuickPatchActiveTheme({ borderRadius: opt.value })}
                    className="h-8 px-2.5 text-xs font-mono"
                  >
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 2: Per-Component Default Type Matrix (Inline & Instant!) */}
        <div className="space-y-3 pb-6 border-b border-(--border-subtle)">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-(--text-primary) flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-(--accent-primary)" />
                <span>
                  {isKo
                    ? '컴포넌트별 기본 Type 설정'
                    : 'Default Component Types for This Theme'}
                </span>
              </h2>
              <p className="text-xs text-(--text-secondary) mt-0.5">
                {isKo
                  ? '여기서 고른 Type이 이 테마의 기본 디자인으로 즉시 적용됩니다. (코드 수정 불필요)'
                  : 'Selected Types apply immediately as defaults across this theme.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {configurableComponents.map((comp) => {
              const types = getComponentTypes(comp.id, comp.types);
              if (types.length === 0) return null;
              const activeTypeId = activeTheme.componentTypes?.[comp.id] || '';
              return (
                <div
                  key={comp.id}
                  className="flex flex-col gap-1.5 py-2.5 px-3 rounded-(--radius-sm) bg-(--bg-primary) border border-(--border-subtle)"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-xs font-semibold text-(--text-primary) truncate">
                      {formatLocaleText(comp.name, locale)}
                    </span>
                    <span className="text-xs font-mono text-(--text-muted) shrink-0">
                      {types.length}
                    </span>
                  </div>
                  <NativeSelect
                    value={activeTypeId}
                    onChange={(e) => handleQuickComponentType(comp.id, e.target.value)}
                    aria-label={`${formatLocaleText(comp.name, locale)} Type`}
                    className="text-xs py-1 px-2 h-8"
                  >
                    <option value="">{isKo ? '기본 Type' : 'Default'}</option>
                    {types.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {formatLocaleText(tp.name, locale)}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 3: Live Mini-App Preview (Real Surface Composition) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-(--text-primary)">
              {isKo ? '실시간 화면 미리보기' : 'Live Theme Preview'}
            </span>
            <span className="text-xs font-mono text-(--text-muted)">
              {activeTheme.colors.bgPrimary} · {activeTheme.colors.primary}
            </span>
          </div>

          <div
            style={{
              backgroundColor: activeTheme.colors.bgPrimary,
              borderColor: activeTheme.colors.borderSubtle,
              borderRadius: activeTheme.borderRadius,
              color: activeTheme.colors.textPrimary,
            }}
            className="border overflow-hidden flex flex-col sm:flex-row min-h-[200px]"
          >
            {/* Mini Sidebar Preview */}
            <div
              style={{
                backgroundColor: resolvedSidebarPreview.bg,
                borderColor: resolvedSidebarPreview.border,
                color: resolvedSidebarPreview.text,
              }}
              className="w-full sm:w-40 shrink-0 p-3 border-b sm:border-b-0 sm:border-r flex flex-col gap-1.5 transition-colors"
            >
              <div className="text-xs font-bold pb-2 flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: activeTheme.colors.primary }}
                />
                <span>Workspace</span>
              </div>
              <div
                style={{
                  backgroundColor: activeTheme.colors.primary,
                  color: onPrimaryColor(activeTheme.colors.primary),
                  borderRadius: activeTheme.borderRadius,
                }}
                className="px-2.5 py-1.5 text-xs font-semibold"
              >
                {isKo ? '대시보드' : 'Dashboard'}
              </div>
              <div className="px-2.5 py-1 text-xs opacity-75">
                {isKo ? '컴포넌트' : 'Components'}
              </div>
              <div className="px-2.5 py-1 text-xs opacity-75">
                {isKo ? '설정' : 'Settings'}
              </div>
            </div>

            {/* Mini Main Canvas Preview */}
            <div className="flex-1 p-4 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">
                    {isKo ? '실시간 테마 적용 확인' : 'Live Theme Composition'}
                  </div>
                  <div
                    style={{ color: activeTheme.colors.textSecondary }}
                    className="text-xs mt-0.5"
                  >
                    {isKo
                      ? '브랜드 컬러, 곡률, 사이드바·버튼 스타일이 즉시 반영됩니다.'
                      : 'Brand accent, corner radius, and surfaces update instantly.'}
                  </div>
                </div>
                <span
                  style={{
                    backgroundColor: activeTheme.colors.primaryLight,
                    color: activeTheme.colors.primary,
                    borderRadius: activeTheme.borderRadius,
                  }}
                  className="text-xs font-mono font-bold px-2 py-0.5 shrink-0"
                >
                  LIVE
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  style={{
                    backgroundColor: activeTheme.colors.primary,
                    color: onPrimaryColor(activeTheme.colors.primary),
                    borderRadius: activeTheme.borderRadius,
                  }}
                  className="text-xs"
                >
                  {isKo ? '주요 액션' : 'Primary Action'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  style={{
                    borderColor: activeTheme.colors.borderStrong,
                    color: activeTheme.colors.textPrimary,
                    borderRadius: activeTheme.borderRadius,
                  }}
                  className="text-xs"
                >
                  {isKo ? '보조 액션' : 'Secondary'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
