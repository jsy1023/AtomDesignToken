'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Card, Button, Badge, Input } from '../ui';
import {
  LayoutGrid,
  List as ListIcon,
  Search,
  ArrowUpRight,
  Palette,
  Layers,
  Shield,
  Zap,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';

interface CardItem {
  id: string;
  category: 'Foundation' | 'Component' | 'Pattern';
  title: string;
  description: string;
  tag: string;
  price: string;
  icon: 'palette' | 'layers' | 'shield' | 'zap';
}

const getInitialCards = (locale: Locale): CardItem[] => {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);

  return [
    {
      id: 'c1',
      category: 'Foundation',
      title: getLocalized('시맨틱 색상 & 다크모드 매트릭스', 'Semantic Color & Dark Mode Matrix', 'セマンティックカラー＆ダークモードマトリックス'),
      description: getLocalized('W3C DTCG 표준 3단계 계층 구조를 준수하는 토큰 기반 컬러 시스템.', 'Token-based color system following the W3C DTCG 3-tier hierarchy.', 'W3C DTCG標準の3階層構造に準拠したトークンベースのカラーシステム。'),
      tag: getLocalized('W3C 표준', 'W3C Standard', 'W3C標準'),
      price: 'Free',
      icon: 'palette',
    },
    {
      id: 'c2',
      category: 'Component',
      title: getLocalized('고접근성 인터랙티브 모달 & 드로어', 'Accessible Interactive Modal & Drawer', '高アクセシビリティ対話型モーダル＆ドロワー'),
      description: getLocalized('포커스 트랩과 키보드 내비게이션을 보장하는 시맨틱 레이어 컴포넌트.', 'Semantic layer components with guaranteed focus trap and keyboard navigation.', 'フォーカストラップとキーボードナビゲーションを保証するセマンティックレイヤーコンポーネント。'),
      tag: 'A11y AAA',
      price: '$19',
      icon: 'layers',
    },
    {
      id: 'c3',
      category: 'Pattern',
      title: getLocalized('B2B 핀테크 인증 & 결제 승인 플로우', 'B2B Fintech Auth & Payment Approval Flow', 'B2Bフィンテック認証＆決済承認フロー'),
      description: getLocalized('실시간 유효성 검증과 가맹점 수수료율 자동 산출 반응형 위젯.', 'Responsive widget with real-time validation and automatic merchant fee calculation.', 'リアルタイム検証と加盟店手数料率の自動算出を備えたレスポンシブウィジェット。'),
      tag: 'Fintech UX',
      price: '$39',
      icon: 'shield',
    },
    {
      id: 'c4',
      category: 'Component',
      title: getLocalized('가변 폰트 & 타이포 스케일러', 'Variable Font & Type Scaler', 'バリアブルフォント＆タイポスケーラー'),
      description: getLocalized('Fluid 폰트 크기 및 행간을 토큰으로 제어하는 타이포그래피 블록.', 'Typography block controlling fluid font sizes and line heights with tokens.', 'Fluidフォントサイズと行間をトークンで制御するタイポグラフィブロック。'),
      tag: 'Typography',
      price: 'Free',
      icon: 'zap',
    },
  ];
};

const UI_COPY: Record<Locale, { all: string; searchPlaceholder: string; select: string; details: string }> = {
  ko: {
    all: '전체',
    searchPlaceholder: '카드 필터...',
    select: '선택',
    details: '상세보기',
  },
  en: {
    all: 'All',
    searchPlaceholder: 'Filter cards...',
    select: 'Select',
    details: 'Details',
  },
  ja: {
    all: 'すべて',
    searchPlaceholder: 'カードを絞り込み...',
    select: '選択',
    details: '詳細を見る',
  },
};

export function CardListBlock() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'ko' || rawLocale === 'ja' || rawLocale === 'en' ? rawLocale : 'en';
  const t = UI_COPY[locale];
  const cards = useMemo(() => getInitialCards(locale), [locale]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCards = cards.filter((c) => {
    const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getIcon = (type: CardItem['icon']) => {
    switch (type) {
      case 'palette':
        return <Palette className="w-4 h-4 text-(--accent-primary)" />;
      case 'layers':
        return <Layers className="w-4 h-4 text-(--accent-primary)" />;
      case 'shield':
        return <Shield className="w-4 h-4 text-(--atom-color-success)" />;
      case 'zap':
        return <Zap className="w-4 h-4 text-(--atom-color-warning)" />;
    }
  };

  return (
    <Card className="overflow-hidden transition-colors">
      {/* 1. Filter Toolbar composed with Button components */}
      <div className="p-4 border-b border-(--border-subtle) bg-(--bg-secondary)/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {['All', 'Foundation', 'Component', 'Pattern'].map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="text-xs py-1 px-2.5 whitespace-nowrap"
            >
              {cat === 'All' ? t.all : cat}
            </Button>
          ))}
        </div>

        {/* View mode & Search */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-(--text-secondary) z-10" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="text-xs pl-7 pr-2.5 py-1 h-auto"
            />
          </div>

          <div className="flex rounded-(--radius-sm) border border-(--border-subtle) p-0.5 bg-(--bg-secondary)">
            <Button
              variant={viewMode === 'grid' ? 'primary' : 'ghost'}
              size="sm"
              isIconOnly
              onClick={() => setViewMode('grid')}
              aria-label="Grid"
              className="p-1 h-auto"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'primary' : 'ghost'}
              size="sm"
              isIconOnly
              onClick={() => setViewMode('list')}
              aria-label="List"
              className="p-1 h-auto"
            >
              <ListIcon className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Cards Viewport composed with UI Card & Badge */}
      <div className="p-4 sm:p-5">
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredCards.map((c) => (
              <Card
                key={c.id}
                interactive
                className="p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="p-2 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle)">
                      {getIcon(c.icon)}
                    </div>
                    <Badge variant="neutral" className="text-[11px]">
                      {c.tag}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-(--text-primary) line-clamp-1 mb-1">
                    {c.title}
                  </h4>
                  <p className="text-xs text-(--text-secondary) line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-(--border-subtle) flex items-center justify-between mt-3 text-xs">
                  <span className="font-semibold text-(--text-primary)">{c.price}</span>
                  <Button variant="ghost" size="sm" className="text-xs font-medium text-(--accent-primary) hover:underline flex items-center gap-0.5 h-auto p-0">
                    <span>{t.select}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredCards.map((c) => (
              <Card
                key={c.id}
                className="p-3 px-4 flex items-center justify-between transition-colors gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle)">
                    {getIcon(c.icon)}
                  </div>
                  <div>
                    <div className="font-semibold text-xs text-(--text-primary)">{c.title}</div>
                    <div className="text-[11px] text-(--text-secondary) line-clamp-1">{c.description}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-xs">
                  <span className="font-semibold text-(--text-primary)">{c.price}</span>
                  <Button variant="secondary" size="sm" className="text-xs py-1 px-2.5">
                    {t.details}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
