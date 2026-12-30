'use client';

import React from 'react';
import { Badge, Button, ThemeSwitcher } from '@/components/ui';
import { Check, FolderSearch, Moon, RotateCcw, Save, Sliders, Sun } from 'lucide-react';
import { useStudio } from '@/components/studio/context/StudioContext';

export function StudioTopBar() {
  const {
    locale,
    t,
    themes,
    selectedThemeId,
    savedThemeId,
    hasUnsavedThemeEdits,
    handleSelectTheme,
    handleToggleThemeMode,
    handleResetAll,
    handleSaveToProject,
    setIsImportProjectOpen,
    isSaving,
    saveSuccess,
    isDirty,
    projectInfo,
    migrationFixes,
    handleFixLegacy,
  } = useStudio();

  const isDark = themes.find((th) => th.id === selectedThemeId)?.mode === 'dark';
  // Clicking a theme anywhere only previews it; the project default is
  // written by the save button (or the Gateway default-theme save).
  const isPreviewingTheme =
    selectedThemeId !== savedThemeId || hasUnsavedThemeEdits;

  return (
    <>
    <header className="shrink-0 w-full bg-(--bg-primary) border-b border-(--border-subtle) px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4 z-20">
      {/* Left: Studio Title & Connection Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle)">
          <Sliders className="w-3.5 h-3.5 text-(--accent-primary) shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-(--text-primary) tracking-tight whitespace-nowrap">
            AtomSystem Studio
          </span>
        </div>

        <span
          className="whitespace-nowrap font-mono text-xs px-2 py-0.5 rounded bg-(--atom-color-success)/10 text-(--atom-color-success) font-semibold border border-(--atom-color-success)/20 flex items-center gap-1.5"
          title="로컬 파일시스템 연동 (/studio)"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-(--atom-color-success) inline-block" />
          <span>{locale === 'ko' ? '로컬 연결됨' : 'Connected'}</span>
        </span>

        {projectInfo && (
          <span
            data-testid="studio-project-badge"
            className="whitespace-nowrap text-xs px-2 py-0.5 rounded bg-(--bg-secondary) text-(--text-primary) font-semibold border border-(--border-subtle)"
            title={`${t('currentProject')}: ${projectInfo.name} (${projectInfo.folder})`}
          >
            {projectInfo.name}
            {projectInfo.folder !== projectInfo.name && (
              <span className="font-mono font-normal text-(--text-secondary)"> · {projectInfo.folder}</span>
            )}
          </span>
        )}
      </div>

      {/* Right: Quick Tools & Project Save */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <ThemeSwitcher
          variant="compact"
          size="sm"
          themes={themes}
          value={selectedThemeId}
          persistKey={false}
          label={locale === 'ko' ? '테마:' : 'Theme:'}
          onThemeChange={(th) => handleSelectTheme(th.id)}
        />

        {isPreviewingTheme && (
          <Badge
            variant="warning"
            className="text-xs whitespace-nowrap hidden md:inline-flex"
            title={t('previewScopeHint')}
          >
            {t('themePreviewUnsaved')}
          </Badge>
        )}
        <Button
          variant="secondary"
          size="sm"
          onClick={handleToggleThemeMode}
          className="flex items-center gap-1 text-xs py-1 px-2.5 h-7"
          title="라이트 / 다크 모드 빠른 전환"
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5 text-(--atom-color-warning)" />
              <span className="hidden md:inline">{locale === 'ko' ? '라이트' : 'Light'}</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-(--accent-primary)" />
              <span className="hidden md:inline">{locale === 'ko' ? '다크' : 'Dark'}</span>
            </>
          )}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsImportProjectOpen(true)}
          className="flex items-center gap-1 text-xs py-1 px-2.5 h-7"
          title={locale === 'ko' ? '기존 프로젝트 코드 분석 및 불러오기' : 'Analyze & Import Project'}
        >
          <FolderSearch className="w-3.5 h-3.5 text-(--accent-primary)" />
          <span className="hidden lg:inline">
            {locale === 'ko' ? '프로젝트 불러오기' : 'Import'}
          </span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleResetAll}
          className="flex items-center gap-1 text-xs py-1 px-2.5 h-7"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('reset')}</span>
        </Button>

        {isDirty && !saveSuccess && (
          <span
            data-testid="studio-unsaved-badge"
            className="whitespace-nowrap text-xs px-2 py-0.5 rounded bg-(--atom-color-warning)/10 text-(--atom-text-warning-accent) font-semibold border border-(--atom-color-warning)/30 flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-(--atom-color-warning) inline-block" />
            <span className="hidden sm:inline">{t('unsavedChanges')}</span>
          </span>
        )}

        <Button
          variant="primary"
          size="sm"
          onClick={() => void handleSaveToProject()}
          disabled={isSaving}
          title={t('saveScopeHint')}
          className={`flex items-center gap-1.5 text-xs py-1 px-3 h-7 font-bold ${
            saveSuccess
              ? 'bg-(--atom-color-success) text-(--atom-text-on-success)'
              : 'bg-(--accent-primary) text-(--atom-text-on-primary)'
          }`}
        >
          {saveSuccess ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>{t('saveSuccess')}</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? t('saving') : t('saveToProject')}</span>
            </>
          )}
        </Button>
      </div>
    </header>
    {migrationFixes.length > 0 && (
      <div
        data-testid="studio-legacy-fix-banner"
        className="shrink-0 w-full bg-(--atom-color-warning)/10 border-b border-(--atom-color-warning)/30 px-4 sm:px-6 py-2 flex flex-wrap items-center gap-2"
      >
        <span className="text-xs text-(--text-primary)">
          {t('legacyFixBanner', { count: migrationFixes.length })}
        </span>
        <span className="text-xs text-(--text-secondary) truncate">
          {migrationFixes.map((f) => f.description).join(' · ')}
        </span>
        <Button
          variant="primary"
          size="sm"
          onClick={() => void handleFixLegacy()}
          className="text-xs py-1 px-3 h-7 font-bold bg-(--accent-primary) text-(--atom-text-on-primary)"
        >
          {t('legacyFixButton')}
        </Button>
      </div>
    )}
    </>
  );
}
