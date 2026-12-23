'use client';

import React, { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { StudioTheme, ThemeCategory } from '@/lib/data/themeData';
import {
  INITIAL_PALETTE_VARIABLES,
  PaletteVariable,
} from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';
import { ThemeBuilder } from './themeManager/ThemeBuilder';
import { exportThemeJson, parseThemeJson } from '@/lib/services/themeBuilder';
import { ThemeListPane } from './themeManager/ThemeListPane';
import { ThemeWorkbench } from './themeManager/ThemeWorkbench';
import {
  CORE_TYPE_COMPONENT_IDS,
  MODE_SURFACE_PALETTE,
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
  const t = useTranslations('studioPage');
  const [builderState, setBuilderState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit' | 'duplicate';
    baseTheme?: StudioTheme | null;
    openCount: number;
  }>({ isOpen: false, mode: 'create', baseTheme: null, openCount: 0 });
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const openBuilder = (
    mode: 'create' | 'edit' | 'duplicate',
    baseTheme: StudioTheme | null
  ) =>
    setBuilderState((prev) => ({
      isOpen: true,
      mode,
      baseTheme,
      openCount: prev.openCount + 1,
    }));

  const handleBuilderApply = (theme: StudioTheme, pairTheme?: StudioTheme) => {
    // Pair first so the main theme ends up selected for preview.
    if (pairTheme) onCreateTheme(pairTheme);
    if (builderState.mode === 'edit') {
      onUpdateTheme(theme);
      onSelectTheme(theme.id);
    } else {
      onCreateTheme(theme);
    }
    setBuilderState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleExportTheme = (theme: StudioTheme) => {
    const blob = new Blob([exportThemeJson(theme)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${theme.id}.theme.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportThemeFile = async (file: File) => {
    const text = await file.text();
    const result = parseThemeJson(text, themes.map((th) => th.id));
    if ('error' in result) {
      setImportStatus(t('themeImportError'));
      return;
    }
    onCreateTheme(result.theme);
    setImportStatus(t('themeImportDone'));
  };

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
    const surface = MODE_SURFACE_PALETTE[nextDark ? 'dark' : 'light'];
    handleQuickPatchActiveTheme({
      mode: nextDark ? 'dark' : 'light',
      paletteBindings: {
        ...(activeTheme.paletteBindings || {}),
        bgPrimary: surface.bgPrimary.token,
        bgSecondary: surface.bgSecondary.token,
        textPrimary: surface.textPrimary.token,
        textSecondary: surface.textSecondary.token,
        borderSubtle: surface.borderSubtle.token,
        borderStrong: surface.borderStrong.token,
      },
      colors: {
        ...activeTheme.colors,
        bgPrimary: surface.bgPrimary.hex,
        bgSecondary: surface.bgSecondary.hex,
        textPrimary: surface.textPrimary.hex,
        textSecondary: surface.textSecondary.hex,
        borderSubtle: surface.borderSubtle.hex,
        borderStrong: surface.borderStrong.hex,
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


  if (builderState.isOpen) {
    return (
      <ThemeBuilder
        key={builderState.openCount}
        mode={builderState.mode}
        baseTheme={builderState.baseTheme}
        themes={themes}
        colorPalettes={colorPalettes}
        configurableComponents={configurableComponents}
        locale={locale}
        onClose={() => setBuilderState((prev) => ({ ...prev, isOpen: false }))}
        onApply={handleBuilderApply}
      />
    );
  }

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
        onNewTheme={() => openBuilder('create', null)}
        onImportThemeFile={(file) => void handleImportThemeFile(file)}
        importStatus={importStatus}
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
          onEditTheme={() => openBuilder('edit', activeTheme)}
          onDuplicateTheme={() => openBuilder('duplicate', activeTheme)}
          onExportTheme={() => handleExportTheme(activeTheme)}
          canDeleteTheme={themes.length > 1}
          onDeleteTheme={onDeleteTheme}
          onQuickBrandColor={handleQuickBrandColor}
          onQuickPatchActiveTheme={handleQuickPatchActiveTheme}
          configurableComponents={configurableComponents}
          onQuickComponentType={handleQuickComponentType}
          resolvedSidebarPreview={resolvedSidebarPreview}
        />
      )}

    </div>
  );
}
