'use client';

import React from 'react';
import { Button, ThemeSwitcher } from '@/components/ui';
import { Check, FolderSearch, Moon, RotateCcw, Save, Sliders, Sun } from 'lucide-react';
import { useStudio } from '@/components/studio/context/StudioContext';

export function StudioTopBar() {
  const {
    locale,
    t,
    themes,
    selectedThemeId,
    handleSelectTheme,
    handleToggleThemeMode,
    handleResetAll,
    handleSaveToProject,
    setIsImportProjectOpen,
    isSaving,
    saveSuccess,
  } = useStudio();

  const isDark = themes.find((th) => th.id === selectedThemeId)?.mode === 'dark';

  return (
    <header className="shrink-0 w-full bg-(--bg-primary) border-b border-(--border-subtle) px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 z-20 shadow-xs">
      {/* Left: Studio Title & Connection Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) shadow-2xs">
          <Sliders className="w-3.5 h-3.5 text-(--accent-primary) shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-(--text-primary) tracking-tight whitespace-nowrap">
            AtomSystem Studio
          </span>
        </div>

        <span
          className="whitespace-nowrap font-mono text-[11px] px-2 py-0.5 rounded bg-(--atom-color-success)/10 text-(--atom-color-success) font-semibold border border-(--atom-color-success)/20 flex items-center gap-1.5 shadow-2xs"
          title="로컬 파일시스템 연동 (/studio)"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-(--atom-color-success) inline-block" />
          <span>{locale === 'ko' ? '로컬 연결됨' : 'Connected'}</span>
        </span>
      </div>

      {/* Right: Quick Tools & Project Save */}
      <div className="flex items-center gap-2 shrink-0">
        <ThemeSwitcher
          variant="compact"
          size="sm"
          themes={themes}
          value={selectedThemeId}
          persistKey={false}
          label={locale === 'ko' ? '테마:' : 'Theme:'}
          onThemeChange={(th) => handleSelectTheme(th.id)}
        />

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

        <Button
          variant="primary"
          size="sm"
          onClick={() => void handleSaveToProject()}
          disabled={isSaving}
          className="flex items-center gap-1.5 text-xs py-1 px-3 h-7 font-bold bg-(--accent-primary) text-(--bg-primary)"
        >
          {saveSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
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
  );
}
