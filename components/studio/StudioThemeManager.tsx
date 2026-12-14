'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import { Badge, Button, Input, NativeSelect } from '@/components/ui';
import { StudioTheme, ThemeCategory } from '@/lib/data/themeData';
import {
  getComponentTypes,
  INITIAL_PALETTE_VARIABLES,
  PaletteVariable,
} from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';
import { StudioThemeEditorModal } from './StudioThemeEditorModal';
import {
  Check,
  Copy,
  Edit2,
  Layers,
  Moon,
  Palette,
  Plus,
  Save,
  Search,
  Sliders,
  Sun,
  Trash2,
} from 'lucide-react';

export interface StudioThemeManagerProps {
  themes?: StudioTheme[];
  activeThemeId?: string;
  paletteVariables?: PaletteVariable[];
  onSelectTheme?: (themeId: string) => void;
  onCreateTheme?: (newTheme: StudioTheme) => void;
  onUpdateTheme?: (updatedTheme: StudioTheme) => void;
  onDeleteTheme?: (themeId: string) => void;
}

const RADIUS_OPTIONS = [
  { label: '0px', value: '0px' },
  { label: '4px', value: '4px' },
  { label: '8px', value: '8px' },
  { label: '12px', value: '12px' },
  { label: '16px', value: '16px' },
  { label: 'Pill', value: '9999px' },
];

const QUICK_BRAND_SWATCHES = [
  { name: 'Blue', paletteId: '--atom-palette-blue-500', hoverId: '--atom-palette-blue-600', lightId: '--atom-palette-blue-50', hex: '#3182f6', hover: '#1b64da', light: '#eff6ff' },
  { name: 'Emerald', paletteId: '--atom-palette-emerald-500', hoverId: '--atom-palette-emerald-600', lightId: '--atom-palette-emerald-50', hex: '#10b981', hover: '#059669', light: '#ecfdf5' },
  { name: 'Violet', paletteId: '--atom-palette-purple-500', hoverId: '--atom-palette-purple-600', lightId: '--atom-palette-purple-50', hex: '#7c3aed', hover: '#6d28d9', light: '#f5f3ff' },
  { name: 'Rose', paletteId: '--atom-palette-rose-500', hoverId: '--atom-palette-rose-600', lightId: '--atom-palette-rose-50', hex: '#f43f5e', hover: '#e11d48', light: '#fff1f2' },
  { name: 'Amber', paletteId: '--atom-palette-amber-500', hoverId: '--atom-palette-amber-600', lightId: '--atom-palette-amber-50', hex: '#f59e0b', hover: '#d97706', light: '#fffbeb' },
  { name: 'Mono', paletteId: '--atom-palette-gray-900', hoverId: '--atom-palette-gray-800', lightId: '--atom-palette-gray-100', hex: '#18181b', hover: '#27272a', light: '#f4f4f5' },
];

const CORE_TYPE_COMPONENT_IDS = [
  'sidebar',
  'button',
  'card',
  'navbar',
  'input',
  'badge',
  'tabs',
  'modal',
];

export function StudioThemeManager(props: StudioThemeManagerProps = {}) {
  const studio = useStudio();
  const themes = props.themes ?? studio.themes;
  const activeThemeId = props.activeThemeId ?? studio.selectedThemeId;
  const paletteVariables = props.paletteVariables ?? studio.paletteVariables;
  const onSelectTheme = props.onSelectTheme ?? studio.handleSelectTheme;
  const onCreateTheme = props.onCreateTheme ?? studio.handleCreateTheme;
  const onUpdateTheme = props.onUpdateTheme ?? studio.handleUpdateTheme;
  const onDeleteTheme = props.onDeleteTheme ?? studio.handleDeleteTheme;
  const savedThemeId = studio.savedThemeId;
  const hasUnsavedThemeEdits = studio.hasUnsavedThemeEdits;
  const isSavingProject = studio.isSaving;
  const handleSaveToProject = studio.handleSaveToProject;
  const components = studio.components;

  const locale = useLocale();
  const isKo = locale === 'ko';

  const [modeFilter, setModeFilter] = useState<'all' | 'light' | 'dark' | 'custom'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ThemeCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editorState, setEditorState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit' | 'duplicate';
    baseTheme?: StudioTheme | null;
  }>({ isOpen: false, mode: 'create', baseTheme: null });

  const availablePalettes = paletteVariables || INITIAL_PALETTE_VARIABLES;
  const colorPalettes = useMemo(
    () => availablePalettes.filter((p) => p.category === 'color' || p.category === 'status'),
    [availablePalettes]
  );

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return themes.filter((t) => {
      if (modeFilter === 'light' && t.mode !== 'light') return false;
      if (modeFilter === 'dark' && t.mode !== 'dark') return false;
      if (modeFilter === 'custom' && !t.isCustom) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [themes, modeFilter, categoryFilter, searchQuery]);

  const activeTheme = themes.find((t) => t.id === activeThemeId) || themes[0];
  const isSavedDefault = Boolean(
    activeTheme && activeTheme.id === savedThemeId && !hasUnsavedThemeEdits
  );

  const resolvedSidebarPreview = useMemo(() => {
    const sidebarTypeId = activeTheme?.componentTypes?.sidebar;
    const sidebarComp = components.find((c) => c.id === 'sidebar');
    const bindings = sidebarTypeId
      ? sidebarComp?.variables?.[0]?.typeBindings?.[sidebarTypeId]
      : undefined;
    const lookup = (palId?: string) =>
      palId ? availablePalettes.find((p) => p.id === palId)?.value : undefined;
    return {
      bg: lookup(bindings?.background) || activeTheme?.colors.bgSecondary,
      text: lookup(bindings?.textColor) || activeTheme?.colors.textPrimary,
      border: lookup(bindings?.borderColor) || activeTheme?.colors.borderSubtle,
    };
  }, [activeTheme, availablePalettes, components]);

  const configurableComponents = useMemo(
    () => components.filter((c) => CORE_TYPE_COMPONENT_IDS.includes(c.id)),
    [components]
  );

  const handleQuickPatchActiveTheme = (patch: Partial<StudioTheme>) => {
    if (!activeTheme) return;
    onUpdateTheme({
      ...activeTheme,
      ...patch,
    });
  };

  const handleQuickBrandColor = (sw: (typeof QUICK_BRAND_SWATCHES)[number]) => {
    if (!activeTheme) return;
    handleQuickPatchActiveTheme({
      brandColor: sw.hex,
      paletteBindings: {
        ...(activeTheme.paletteBindings || {}),
        primary: sw.paletteId,
        primaryHover: sw.hoverId,
        primaryLight: sw.lightId,
      },
      colors: {
        ...activeTheme.colors,
        primary: sw.hex,
        primaryHover: sw.hover,
        primaryLight: sw.light,
      },
    });
  };

  const handleToggleActiveMode = () => {
    if (!activeTheme) return;
    const nextDark = activeTheme.mode !== 'dark';
    handleQuickPatchActiveTheme({
      mode: nextDark ? 'dark' : 'light',
      paletteBindings: {
        ...(activeTheme.paletteBindings || {}),
        bgPrimary: nextDark ? '--atom-palette-gray-950' : '--atom-palette-white',
        bgSecondary: nextDark ? '--atom-palette-gray-900' : '--atom-palette-gray-50',
        textPrimary: nextDark ? '--atom-palette-gray-50' : '--atom-palette-gray-900',
        textSecondary: nextDark ? '--atom-palette-gray-400' : '--atom-palette-gray-700',
        borderSubtle: nextDark ? '--atom-palette-gray-800' : '--atom-palette-gray-200',
        borderStrong: nextDark ? '--atom-palette-gray-700' : '--atom-palette-gray-300',
      },
      colors: {
        ...activeTheme.colors,
        bgPrimary: nextDark ? '#0a0a0a' : '#ffffff',
        bgSecondary: nextDark ? '#141414' : '#f8fafc',
        textPrimary: nextDark ? '#f4f4f5' : '#0f172a',
        textSecondary: nextDark ? '#a1a1aa' : '#475569',
        borderSubtle: nextDark ? '#27272a' : '#e2e8f0',
        borderStrong: nextDark ? '#3f3f46' : '#cbd5e1',
      },
    });
  };

  const handleQuickComponentType = (compId: string, typeId: string) => {
    if (!activeTheme) return;
    const nextMap = { ...(activeTheme.componentTypes || {}) };
    if (typeId) {
      nextMap[compId] = typeId;
    } else {
      delete nextMap[compId];
    }
    handleQuickPatchActiveTheme({ componentTypes: nextMap });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
      {/* LEFT PANE: Compact, Instant-Switch Theme List */}
      <section className="w-full lg:w-80 xl:w-96 shrink-0 border-b lg:border-b-0 lg:border-r border-(--border-subtle) flex flex-col lg:h-full min-h-0 bg-(--bg-primary)">
        {/* Search & New Theme Header */}
        <div className="shrink-0 p-3.5 border-b border-(--border-subtle) space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Palette className="w-4 h-4 text-(--accent-primary) shrink-0" />
              <h2 className="text-sm font-bold text-(--text-primary) truncate">
                {isKo ? '테마 목록' : 'Themes'}
              </h2>
              <span className="text-[11px] font-mono text-(--text-muted)">
                {filteredThemes.length}
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setEditorState({ isOpen: true, mode: 'create', baseTheme: null })}
              className="text-xs py-1 px-2.5 h-7 shrink-0"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              <span>{isKo ? '새 테마' : 'New'}</span>
            </Button>
          </div>

          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isKo ? '테마 이름 검색 (예: Linear, Stripe...)' : 'Search themes...'}
            leftIcon={<Search className="w-3.5 h-3.5" />}
            className="text-xs py-1.5"
          />

          {/* Compact Filter Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'all', label: isKo ? '전체' : 'All' },
                  { id: 'light', label: isKo ? '라이트' : 'Light' },
                  { id: 'dark', label: isKo ? '다크' : 'Dark' },
                  { id: 'custom', label: isKo ? '커스텀' : 'Custom' },
                ] as const
              ).map((f) => (
                <Button
                  key={f.id}
                  variant={modeFilter === f.id ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setModeFilter(f.id)}
                  className="text-[11px] py-1 px-2 h-auto shrink-0"
                >
                  {f.label}
                </Button>
              ))}
            </div>

            <div className="w-24 shrink-0">
              <NativeSelect
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as ThemeCategory)}
                aria-label={isKo ? '카테고리 필터' : 'Category filter'}
                className="text-[11px] py-1 px-2 h-auto"
              >
                <option value="all">{isKo ? '모든 분류' : 'All'}</option>
                <option value="fintech">{isKo ? '핀테크' : 'Fintech'}</option>
                <option value="developer">{isKo ? '개발자' : 'Dev'}</option>
                <option value="minimal">{isKo ? '미니멀' : 'Minimal'}</option>
                <option value="lifestyle">{isKo ? '라이프' : 'Lifestyle'}</option>
              </NativeSelect>
            </div>
          </div>
        </div>

        {/* Scrollable Theme Rows — 1 click applies immediately */}
        <div className="flex-1 min-h-0 max-h-64 lg:max-h-none overflow-y-auto studio-scrollbar p-2 space-y-1">
          {filteredThemes.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <p className="text-xs text-(--text-secondary)">
                {isKo ? '검색 결과가 없습니다.' : 'No themes match your filter.'}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setModeFilter('all');
                  setCategoryFilter('all');
                }}
              >
                {isKo ? '필터 초기화' : 'Reset Filters'}
              </Button>
            </div>
          ) : (
            filteredThemes.map((t) => {
              const isActive = t.id === activeThemeId;
              const typeCount = Object.keys(t.componentTypes || {}).length;
              return (
                <Button
                  key={t.id}
                  variant={isActive ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => onSelectTheme(t.id)}
                  className={`w-full !justify-between px-3 py-2.5 h-auto rounded-(--radius-sm) border transition-colors ${
                    isActive
                      ? 'border-(--accent-primary) bg-(--accent-primary)/8 text-(--text-primary)'
                      : 'border-transparent hover:bg-(--bg-secondary)/70 text-(--text-primary)'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* 3-dot swatch strip */}
                    <div className="flex items-center -space-x-1 shrink-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-(--bg-primary)"
                        style={{ backgroundColor: t.colors.primary }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-(--border-subtle)"
                        style={{ backgroundColor: t.colors.bgPrimary }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-(--border-subtle)"
                        style={{ backgroundColor: t.colors.textPrimary }}
                      />
                    </div>
                    <div className="min-w-0 text-left">
                      <div className="text-xs font-semibold truncate text-(--text-primary)">
                        {formatLocaleText(t.name, locale)}
                      </div>
                      <div className="text-[10px] font-mono text-(--text-muted) truncate">
                        {t.borderRadius}
                        {typeCount > 0
                          ? ` · ${typeCount} ${isKo ? '타입 지정' : 'types'}`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {t.id === savedThemeId && (
                      <Badge variant="success" className="text-[10px] px-1.5 py-0">
                        {isKo ? '기본값' : 'Default'}
                      </Badge>
                    )}
                    {t.mode === 'dark' ? (
                      <Moon className="w-3.5 h-3.5 text-(--text-muted)" />
                    ) : (
                      <Sun className="w-3.5 h-3.5 text-(--text-muted)" />
                    )}
                    {isActive && <Check className="w-3.5 h-3.5 text-(--accent-primary)" />}
                  </div>
                </Button>
              );
            })
          )}
        </div>
      </section>

      {/* RIGHT PANE: Inline Live Theme Workbench (Zero-Modal Everyday Editing) */}
      {activeTheme && (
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
                  <Badge variant="neutral" className="font-mono uppercase text-[10px]">
                    {activeTheme.mode}
                  </Badge>
                  <Badge
                    variant={isSavedDefault ? 'success' : 'warning'}
                    className="text-[10px]"
                  >
                    {isSavedDefault
                      ? isKo
                        ? '배포 기본 테마'
                        : 'Project Default'
                      : isKo
                        ? '미리보기 중 · 미저장'
                        : 'Preview · Unsaved'}
                  </Badge>
                </div>
                <p className="text-xs text-(--text-secondary) leading-relaxed">
                  {activeTheme.description}
                </p>
                {!isSavedDefault && (
                  <p className="text-[11px] text-(--text-muted)">
                    {isKo
                      ? '오른쪽 버튼으로 저장하면 실제 앱·홈페이지(css/atom-ui.css)의 배포 기본 테마로 반영됩니다.'
                      : 'Save to apply this theme as the deployed default in css/atom-ui.css and tokens/tokens.json.'}
                  </p>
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
                          : isKo
                            ? '프로젝트 기본값으로 적용'
                            : 'Set as Project Default'}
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
                  onClick={() => setEditorState({ isOpen: true, mode: 'edit', baseTheme: activeTheme })}
                  className="text-xs h-8 px-2.5"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1.5 text-(--accent-primary)" />
                  <span>{isKo ? '토큰 수정' : 'Edit Tokens'}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => setEditorState({ isOpen: true, mode: 'duplicate', baseTheme: activeTheme })}
                  title={isKo ? '테마 복제' : 'Duplicate Theme'}
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
                {themes.length > 1 && (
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
                  <span className="text-[11px] font-mono text-(--text-muted)">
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
                  <span className="text-[11px] font-mono text-(--text-muted)">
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
                  <h3 className="text-sm font-bold text-(--text-primary) flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-(--accent-primary)" />
                    <span>
                      {isKo
                        ? '컴포넌트별 기본 Type 설정'
                        : 'Default Component Types for This Theme'}
                    </span>
                  </h3>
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
                        <span className="text-[10px] font-mono text-(--text-muted) shrink-0">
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
                <span className="text-[11px] font-mono text-(--text-muted)">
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
                      color: '#ffffff',
                      borderRadius: activeTheme.borderRadius,
                    }}
                    className="px-2.5 py-1.5 text-[11px] font-semibold"
                  >
                    {isKo ? '대시보드' : 'Dashboard'}
                  </div>
                  <div className="px-2.5 py-1 text-[11px] opacity-75">
                    {isKo ? '컴포넌트' : 'Components'}
                  </div>
                  <div className="px-2.5 py-1 text-[11px] opacity-75">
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
                      className="text-[10px] font-mono font-bold px-2 py-0.5 shrink-0"
                    >
                      LIVE
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      style={{
                        backgroundColor: activeTheme.colors.primary,
                        color: '#ffffff',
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
      )}

      <StudioThemeEditorModal
        isOpen={editorState.isOpen}
        mode={editorState.mode}
        baseTheme={editorState.baseTheme}
        themes={themes}
        colorPalettes={colorPalettes}
        locale={locale}
        onClose={() => setEditorState((prev) => ({ ...prev, isOpen: false }))}
        onCreateTheme={onCreateTheme}
        onUpdateTheme={onUpdateTheme}
      />
    </div>
  );
}
