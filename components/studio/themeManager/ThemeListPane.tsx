'use client';

import React, { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Badge, Button, Input, NativeSelect } from '@/components/ui';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import { StudioTheme, ThemeCategory } from '@/lib/data/themeData';
import { ThemeModeFilter } from './themeManagerConstants';
import { Check, Moon, Palette, Plus, Search, Sun, Upload } from 'lucide-react';

export interface ThemeListPaneProps {
  isKo: boolean;
  locale: string;
  filteredThemes: StudioTheme[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  modeFilter: ThemeModeFilter;
  onModeFilterChange: (value: ThemeModeFilter) => void;
  categoryFilter: ThemeCategory;
  onCategoryFilterChange: (value: ThemeCategory) => void;
  activeThemeId: string;
  savedThemeId?: string;
  onSelectTheme: (themeId: string) => void;
  onNewTheme: () => void;
  onImportThemeFile?: (file: File) => void;
  importStatus?: string | null;
}

// Left pane of StudioThemeManager: search, filters, and the instant-switch
// theme list (1219 Task 5 split; markup moved verbatim).
export function ThemeListPane({
  isKo,
  locale,
  filteredThemes,
  searchQuery,
  onSearchQueryChange,
  modeFilter,
  onModeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  activeThemeId,
  savedThemeId,
  onSelectTheme,
  onNewTheme,
  onImportThemeFile,
  importStatus,
}: ThemeListPaneProps) {
  const t = useTranslations('studioPage');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setSearchQuery = onSearchQueryChange;
  const setModeFilter = onModeFilterChange;
  const setCategoryFilter = onCategoryFilterChange;
  return (
    <section className="w-full lg:w-80 xl:w-96 shrink-0 border-b lg:border-b-0 lg:border-r border-(--border-subtle) flex flex-col lg:h-full min-h-0 bg-(--bg-primary)">
      {/* Search & New Theme Header */}
      <div className="shrink-0 p-3.5 border-b border-(--border-subtle) space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="w-4 h-4 text-(--accent-primary) shrink-0" />
            <h2 className="text-sm font-bold text-(--text-primary) truncate">
              {isKo ? '테마 목록' : 'Themes'}
            </h2>
            <span className="text-xs font-mono text-(--text-muted)">
              {filteredThemes.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onImportThemeFile && (
              <>
                <span className="hidden">
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    aria-label={t('themeImportJson')}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportThemeFile(file);
                      e.target.value = '';
                    }}
                  />
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  title={t('themeImportJson')}
                  className="text-xs py-1 px-2.5 h-7"
                >
                  <Upload className="w-3.5 h-3.5 mr-1" />
                  <span>JSON</span>
                </Button>
              </>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={onNewTheme}
              className="text-xs py-1 px-2.5 h-7"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              <span>{isKo ? '새 테마' : 'New'}</span>
            </Button>
          </div>
        </div>

        {importStatus && (
          <p className="text-xs text-(--text-secondary)" role="status">
            {importStatus}
          </p>
        )}
        <p className="text-xs text-(--text-muted) leading-relaxed">
          {t('themeClickPreviewNote')}
        </p>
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
                className="text-xs py-1 px-2 h-auto shrink-0"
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
              className="text-xs py-1 px-2 h-auto"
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
                    <div className="text-xs font-mono text-(--text-muted) truncate">
                      {t.borderRadius}
                      {typeCount > 0
                        ? ` · ${typeCount} ${isKo ? '타입 지정' : 'types'}`
                        : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {t.id === savedThemeId && (
                    <Badge variant="success" className="text-xs px-1.5 py-0">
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
  );
}
