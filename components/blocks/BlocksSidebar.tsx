'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useI18n } from '@/lib/i18n';
import { BLOCKS_COLLECTION, BLOCK_CATEGORIES, BlockItem } from '@/lib/data/blocks';
import { Input, SideMenu, SideMenuGroup, SideMenuItem } from '@/components/ui';
import { Search, Layers, ChevronRight } from 'lucide-react';

interface BlocksSidebarProps {
  activeId: string;
}

export function BlocksSidebar({ activeId }: BlocksSidebarProps) {
  const { locale } = useI18n();
  const { theme } = useThemeEditor();
  const brandColor = theme?.color?.primary || 'var(--accent-primary)';
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBlocks = BLOCKS_COLLECTION.filter((block) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      block.title.toLowerCase().includes(q) ||
      block.englishTitle.toLowerCase().includes(q) ||
      block.id.toLowerCase().includes(q)
    );
  });

  return (
    <aside className="atom-u-w-64 atom-u-border-r atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-p-4 atom-u-flex atom-u-flex-col atom-u-shrink-0 atom-u-h-full atom-u-overflow-y-auto">
      {/* 1. Header & Search */}
      <div className="atom-u-mb-4 atom-u-space-y-2">
        <div className="atom-u-flex atom-u-items-center atom-u-justify-between">
          <Link
            href="/blocks"
            className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-text-xs atom-u-font-semibold atom-u-text-text-primary atom-u-hover-text-accent-primary atom-u-transition-colors"
          >
            <Layers className="atom-u-w-3-5 atom-u-h-3-5" />
            <span>{locale === 'en' ? 'Design Blocks' : locale === 'ja' ? 'デザインブロック' : '디자인 블록 카탈로그'}</span>
          </Link>
          <span className="atom-u-font-mono atom-u-text-11px atom-u-px-1-5 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-text-text-secondary atom-u-border atom-u-border-border-subtle">
            {BLOCKS_COLLECTION.length}
          </span>
        </div>

        <Input
          type="text"
          leftIcon={<Search className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={locale === 'en' ? 'Search blocks...' : locale === 'ja' ? 'ブロック検索...' : '블록 검색...'}
          className="atom-u-text-xs atom-u-py-1-5 atom-u-h-auto"
        />
      </div>

      {/* 2. Block List by Category using SideMenu */}
      <SideMenu variant="default" size="sm" className="atom-u-space-y-3">
        {BLOCK_CATEGORIES.filter((cat) => cat.id !== 'all').map((cat) => {
          const categoryBlocks = filteredBlocks.filter((b) => b.category === cat.id);
          if (categoryBlocks.length === 0) return null;

          return (
            <SideMenuGroup key={cat.id} label={cat.name}>
              {categoryBlocks.map((block) => {
                const isActive = activeId === block.id;
                return (
                  <Link key={block.id} href={`/blocks/${block.id}`} className="atom-u-no-underline atom-u-block">
                    <SideMenuItem
                      active={isActive}
                      label={block.title}
                      badge={
                        <ChevronRight
                          className={`atom-u-w-3 atom-u-h-3 atom-u-shrink-0 ${
                            isActive ? 'atom-u-text-white' : 'atom-u-opacity-40'
                          }`}
                        />
                      }
                    />
                  </Link>
                );
              })}
            </SideMenuGroup>
          );
        })}
      </SideMenu>
    </aside>
  );
}
