'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { StudioTheme, ThemeCategory } from '@/lib/data/themeData';
import {
  INITIAL_PALETTE_VARIABLES,
  PaletteVariable,
} from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';
import { StudioThemeEditorModal } from './StudioThemeEditorModal';
import { ThemeListPane } from './themeManager/ThemeListPane';
import { ThemeWorkbench } from './themeManager/ThemeWorkbench';
import {
  CORE_TYPE_COMPONENT_IDS,
  QuickBrandSwatch,
  ThemeModeFilter,
} from './themeManager/themeManagerConstants';

export interface StudioThemeManagerProps {
  themes?: StudioTheme[];
  activeThemeId?: string;
  paletteVariables?: PaletteVariable[];
  onSelectTheme?: (themeId: string) => void;
  onCreateTheme?: (newTheme: StudioTheme) => void;
  onUpdateTheme?: (updatedTheme: StudioTheme) => void;
  onDeleteTheme?: (themeId: string) => void;
}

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

  const [modeFilter, setModeFilter] = useState<ThemeModeFilter>('all');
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

  const handleQuickBrandColor = (sw: QuickBrandSwatch) => {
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
      <ThemeListPane
        isKo={isKo}
        locale={locale}
        filteredThemes={filteredThemes}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        modeFilter={modeFilter}
        onModeFilterChange={setModeFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        activeThemeId={activeThemeId}
        savedThemeId={savedThemeId}
        onSelectTheme={onSelectTheme}
        onNewTheme={() =>
          setEditorState({ isOpen: true, mode: 'create', baseTheme: null })
        }
      />

      {activeTheme && (
        <ThemeWorkbench
          isKo={isKo}
          locale={locale}
          activeTheme={activeTheme}
          isSavedDefault={isSavedDefault}
          isSavingProject={isSavingProject}
          onSaveToProject={() => void handleSaveToProject()}
          onToggleActiveMode={handleToggleActiveMode}
          onEditTheme={() =>
            setEditorState({ isOpen: true, mode: 'edit', baseTheme: activeTheme })
          }
          onDuplicateTheme={() =>
            setEditorState({
              isOpen: true,
              mode: 'duplicate',
              baseTheme: activeTheme,
            })
          }
          canDeleteTheme={themes.length > 1}
          onDeleteTheme={onDeleteTheme}
          onQuickBrandColor={handleQuickBrandColor}
          onQuickPatchActiveTheme={handleQuickPatchActiveTheme}
          configurableComponents={configurableComponents}
          onQuickComponentType={handleQuickComponentType}
          resolvedSidebarPreview={resolvedSidebarPreview}
        />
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
