'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Header } from '@/components/Header';
import { useI18n } from '@/lib/i18n';
import { Button, Input } from '@/components/ui';
import { BLOCK_CATEGORIES, BLOCKS_COLLECTION, BlockCategoryId } from '@/lib/data/blocks';
import { BlockViewerCard } from '@/components/blocks/BlockViewerCard';
import { Moon, Search, Sun } from 'lucide-react';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';

export default function BlocksHubPage() {
  const { t, locale } = useI18n();
  const { colorMode, toggleColorMode } = useThemeEditor();
  const [selectedCategory, setSelectedCategory] = useState<BlockCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const tabBarRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<BlockCategoryId, HTMLElement | null>>>({});

  // Keep the selected category visible in the one-line scrollable tab bar
  // without scrolling the page itself.
  useEffect(() => {
    const bar = tabBarRef.current;
    const tab = tabRefs.current[selectedCategory];
    if (!bar || !tab) return;
    const left = tab.offsetLeft - bar.offsetLeft;
    if (left < bar.scrollLeft) {
      bar.scrollTo({ left, behavior: 'smooth' });
    } else if (left + tab.offsetWidth > bar.scrollLeft + bar.clientWidth) {
      bar.scrollTo({ left: left + tab.offsetWidth - bar.clientWidth, behavior: 'smooth' });
    }
  }, [selectedCategory]);

  const getCategoryName = (catId: string, fallback: string) => {
    switch (catId) {
      case 'all': return t('blocks.allBlocks', fallback);
      case 'pages': return t('blocks.pages', fallback);
      case 'chart': return t('blocks.realtimeChart', fallback);
      case 'chat': return t('blocks.chat', fallback);
      case 'card': return t('blocks.cardList', fallback);
      case 'slider': return t('blocks.slider', fallback);
      case 'files': return t('blocks.fileExplorer', fallback);
      default: return fallback;
    }
  };

  const filteredBlocks = BLOCKS_COLLECTION.filter((block) => {
    const matchesCategory = selectedCategory === 'all' || block.category === selectedCategory;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      block.title.toLowerCase().includes(query) ||
      block.summary.toLowerCase().includes(query) ||
      block.englishTitle.toLowerCase().includes(query) ||
      block.id.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col font-sans transition-colors">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Header: title + subcopy + search */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary) mb-2">
              {t('blocks.title')}
            </h1>
            <p className="text-xs sm:text-sm text-(--text-secondary) max-w-xl leading-relaxed">
              {t('blocks.description')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Light/dark preview switcher: toggling the site color mode
                re-themes every block preview through the same postMessage
                sync the viewer cards already use. */}
            <div
              role="group"
              aria-label={t('blocks.title')}
              className="flex items-center gap-1 rounded-full border border-(--border-subtle) p-1"
            >
              <Button
                variant={colorMode === 'light' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={colorMode === 'light'}
                onClick={() => { if (colorMode !== 'light') toggleColorMode(); }}
                className="min-h-8 rounded-full px-3 text-xs font-medium"
              >
                <Sun className="w-3.5 h-3.5" />
                {t('blocks.lightMode')}
              </Button>
              <Button
                variant={colorMode === 'dark' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={colorMode === 'dark'}
                onClick={() => { if (colorMode !== 'dark') toggleColorMode(); }}
                className="min-h-8 rounded-full px-3 text-xs font-medium"
              >
                <Moon className="w-3.5 h-3.5" />
                {t('blocks.darkMode')}
              </Button>
            </div>
            <Input
              type="text"
              leftIcon={<Search className="w-3.5 h-3.5 text-(--text-secondary)" />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('blocks.searchPlaceholder')}
              className="w-full sm:w-64 text-xs pr-3 py-1.5 h-auto"
            />
          </div>
        </div>

        {/* Sticky category tab bar: one nowrap line that scrolls sideways
            on narrow screens (solid surface + border, no blur, no fade).
            Every tab is a bordered pill; only the active one is filled. */}
        <div className="sticky top-11 z-30 bg-(--bg-primary) py-2 border-b border-(--border-subtle) mb-8">
          <div
            ref={tabBarRef}
            className="flex flex-nowrap gap-2 overflow-x-auto scrollbar-none"
          >
            {BLOCK_CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                ref={(el) => {
                  tabRefs.current[cat.id] = el;
                }}
                variant={selectedCategory === cat.id ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className="shrink-0 whitespace-nowrap min-h-10 rounded-full px-4 text-xs font-medium"
              >
                {getCategoryName(cat.id, cat.name)}
              </Button>
            ))}
          </div>
        </div>

        {/* Full-width live showcase stack */}
        {filteredBlocks.length === 0 ? (
          <div className="py-20 text-center rounded-(--radius) border border-dashed border-(--border-subtle)">
            <h2 className="text-sm font-semibold text-(--text-primary)">{t('blocks.noResults')}</h2>
            <p className="text-xs text-(--text-secondary) mt-1">{t('blocks.noResultsHint')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {filteredBlocks.map((block) => (
              <BlockViewerCard key={block.id} block={block} />
            ))}
          </div>
        )}

        {/* Recipes cross-link: blocks compose into screens there. */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-(--border-subtle) px-5 py-4">
          <p className="text-xs sm:text-sm text-(--text-secondary)">{t('blocks.recipesHint')}</p>
          <Button href={`/${locale}/recipes`} variant="secondary" size="sm" className="shrink-0 min-h-10 px-4 text-xs font-medium">
            {t('blocks.recipesLink')} →
          </Button>
        </div>
      </main>
    </div>
  );
}
