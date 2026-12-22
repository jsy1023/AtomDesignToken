'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Card, Button, Badge, Input, Section } from '../ui';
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


type BlockLocale = 'ko' | 'en' | 'ja';

/**
 * Locale for block copy without a framework i18n dependency: pass
 * `locale` explicitly, or it follows <html lang> / the browser language
 * after mount (initial render uses 'ko', the system default).
 */
function useBlockLocale(localeProp?: BlockLocale): BlockLocale {
  const [detected, setDetected] = useState<BlockLocale>('ko');
  useEffect(() => {
    if (localeProp) return;
    const lang = (document.documentElement.lang || navigator.language || '').toLowerCase();
    if (lang.startsWith('ja')) setDetected('ja');
    else if (lang.startsWith('en')) setDetected('en');
    else if (lang.startsWith('ko')) setDetected('ko');
  }, [localeProp]);
  return localeProp ?? detected;
}

export function CardListBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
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
        return <Palette className="atom-u-w-4 atom-u-h-4 atom-u-text-accent-primary" />;
      case 'layers':
        return <Layers className="atom-u-w-4 atom-u-h-4 atom-u-text-accent-primary" />;
      case 'shield':
        return <Shield className="atom-u-w-4 atom-u-h-4 atom-u-text-color-success" />;
      case 'zap':
        return <Zap className="atom-u-w-4 atom-u-h-4 atom-u-text-color-warning" />;
    }
  };

  return (
    <Section spacing="none" className="atom-u-overflow-hidden atom-u-transition-colors">
      {/* 1. Filter Toolbar composed with Button components */}
      <div className="atom-u-p-4 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-20 atom-u-flex atom-u-flex-col atom-u-sm-flex-row atom-u-sm-items-center atom-u-justify-between atom-u-gap-3">
        {/* Category Pills */}
        <div className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-overflow-x-auto atom-u-scrollbar-none">
          {['All', 'Foundation', 'Component', 'Pattern'].map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="atom-u-text-xs atom-u-py-1 atom-u-px-2-5 atom-u-whitespace-nowrap"
            >
              {cat === 'All' ? t.all : cat}
            </Button>
          ))}
        </div>

        {/* View mode & Search */}
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
          <div className="atom-u-relative">
            <Search className="atom-u-w-3-5 atom-u-h-3-5 atom-u-absolute atom-u-left-2-5 atom-u-top-1-2 atom-u-translate-y-1-2 atom-u-text-text-secondary atom-u-z-10" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="atom-u-text-xs atom-u-pl-7 atom-u-pr-2-5 atom-u-py-1 atom-u-h-auto"
            />
          </div>

          <div className="atom-u-flex atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-p-0-5 atom-u-bg-bg-secondary">
            <Button
              variant={viewMode === 'grid' ? 'primary' : 'ghost'}
              size="sm"
              isIconOnly
              onClick={() => setViewMode('grid')}
              aria-label="Grid"
              className="atom-u-p-1 atom-u-h-auto"
            >
              <LayoutGrid className="atom-u-w-3-5 atom-u-h-3-5" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'primary' : 'ghost'}
              size="sm"
              isIconOnly
              onClick={() => setViewMode('list')}
              aria-label="List"
              className="atom-u-p-1 atom-u-h-auto"
            >
              <ListIcon className="atom-u-w-3-5 atom-u-h-3-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Cards Viewport composed with UI Card & Badge */}
      <div className="atom-u-p-4 atom-u-sm-p-5">
        {viewMode === 'grid' ? (
          <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-3-5">
            {filteredCards.map((c) => (
              <Card
                key={c.id}
                interactive
                className="atom-u-p-4 atom-u-flex atom-u-flex-col atom-u-justify-between"
              >
                <div>
                  <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-mb-2-5">
                    <div className="atom-u-p-2 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-border atom-u-border-border-subtle">
                      {getIcon(c.icon)}
                    </div>
                    <Badge variant="neutral" className="atom-u-text-11px">
                      {c.tag}
                    </Badge>
                  </div>
                  <h4 className="atom-u-font-semibold atom-u-text-xs atom-u-text-text-primary atom-u-line-clamp-1 atom-u-mb-1">
                    {c.title}
                  </h4>
                  <p className="atom-u-text-xs atom-u-text-text-secondary atom-u-line-clamp-2 atom-u-leading-relaxed">
                    {c.description}
                  </p>
                </div>

                <div className="atom-u-pt-3 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-items-center atom-u-justify-between atom-u-mt-3 atom-u-text-xs">
                  <span className="atom-u-font-semibold atom-u-text-text-primary">{c.price}</span>
                  <Button variant="ghost" size="sm" className="atom-u-text-xs atom-u-font-medium atom-u-text-accent-primary atom-u-hover-underline atom-u-flex atom-u-items-center atom-u-gap-0-5 atom-u-h-auto atom-u-p-0">
                    <span>{t.select}</span>
                    <ArrowUpRight className="atom-u-w-3 atom-u-h-3" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="atom-u-space-y-2">
            {filteredCards.map((c) => (
              <Card
                key={c.id}
                className="atom-u-p-3 atom-u-px-4 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-transition-colors atom-u-gap-3"
              >
                <div className="atom-u-flex atom-u-items-center atom-u-gap-3">
                  <div className="atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-border atom-u-border-border-subtle">
                    {getIcon(c.icon)}
                  </div>
                  <div>
                    <div className="atom-u-font-semibold atom-u-text-xs atom-u-text-text-primary">{c.title}</div>
                    <div className="atom-u-text-11px atom-u-text-text-secondary atom-u-line-clamp-1">{c.description}</div>
                  </div>
                </div>
                <div className="atom-u-flex atom-u-items-center atom-u-gap-3 atom-u-shrink-0 atom-u-text-xs">
                  <span className="atom-u-font-semibold atom-u-text-text-primary">{c.price}</span>
                  <Button variant="secondary" size="sm" className="atom-u-text-xs atom-u-py-1 atom-u-px-2-5">
                    {t.details}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
