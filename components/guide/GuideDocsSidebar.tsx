'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import { SEARCH_COMPONENTS } from '@/lib/data/siteSearchIndex';
import { Badge } from '@/components/ui';
import {
  BookOpen,
  Terminal,
  Bot,
  Code2,
  Sliders,
  Play,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

interface GuideSectionLink {
  id: string;
  label: { ko: string; en: string; ja: string };
  icon: React.ElementType;
}

const GUIDE_SECTIONS: GuideSectionLink[] = [
  {
    id: 'getting-started',
    label: { ko: '빠른 시작 & 사용 방식', en: 'Quick Start & Usage', ja: 'クイックスタート' },
    icon: BookOpen,
  },
  {
    id: 'role-onboarding',
    label: { ko: '역할별 시작하기', en: 'Start by Role', ja: '役割別スタート' },
    icon: BookOpen,
  },
  {
    id: 'cli-reference',
    label: { ko: 'CLI 명령어 레퍼런스', en: 'CLI Reference', ja: 'CLI リファレンス' },
    icon: Terminal,
  },
  {
    id: 'local-studio',
    label: { ko: '로컬 스튜디오 & Figma', en: 'Local Studio & Figma', ja: 'ローカルStudio & Figma' },
    icon: Sliders,
  },
  {
    id: 'ai-mechanism',
    label: { ko: 'AI 에이전트 연동 원리', en: 'AI Agent Pipeline', ja: 'AIエージェント連携' },
    icon: Bot,
  },
  {
    id: 'frameworks',
    label: { ko: '프레임워크별 코드 적용', en: 'Framework Guides', ja: 'フレームワーク別ガイド' },
    icon: Code2,
  },
  {
    id: 'playground',
    label: { ko: '실시간 클래스 체험', en: 'Interactive Playground', ja: 'リアルタイム体験' },
    icon: Play,
  },
  {
    id: 'principles',
    label: { ko: '핵심 설계 원칙', en: 'Core Principles', ja: 'コア設計原則' },
    icon: ShieldCheck,
  },
];

const EXTRA_LINKS = [
  { href: '/principles', label: { ko: '원칙 (Principles)', en: 'Principles', ja: '設計原則' } },
  { href: '/layout', label: { ko: '레이아웃 & 간격', en: 'Layout & Spacing', ja: 'レイアウト＆余白' } },
  { href: '/motion', label: { ko: '모션 (Motion)', en: 'Motion', ja: 'モーション' } },
  { href: '/icons', label: { ko: '아이콘 (Icons)', en: 'Icons', ja: 'アイコン' } },
  { href: '/dependencies', label: { ko: '디펜던시 (Dependencies)', en: 'Dependencies', ja: '依存関係' } },
];

export function GuideDocsSidebar() {
  const { locale } = useI18n();

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-6 sticky top-20 max-h-[calc(100vh-100px)] overflow-y-auto pr-3 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-(--border-subtle)">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-(--accent-primary)" />
          <span className="font-bold text-sm text-(--text-primary)">Documentation</span>
        </div>
        <Badge variant="neutral" className="font-mono text-[11px]">
          {locale === 'ko' ? `${SEARCH_COMPONENTS.length}종` : locale === 'ja' ? `${SEARCH_COMPONENTS.length}種` : SEARCH_COMPONENTS.length}
        </Badge>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold text-(--text-muted) uppercase tracking-wider px-2 mb-1">
          Getting Started
        </span>
        {GUIDE_SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="px-2.5 py-1.5 rounded-(--radius-sm) text-xs font-medium text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary) transition-colors flex items-center gap-2"
            >
              <Icon className="w-3.5 h-3.5 text-(--text-muted) shrink-0" />
              <span>{item.label[locale]}</span>
            </a>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 pt-3 border-t border-(--border-subtle)">
        <span className="text-[11px] font-semibold text-(--text-muted) uppercase tracking-wider px-2 mb-1">
          Foundations &amp; Specs
        </span>
        {EXTRA_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="px-2.5 py-1.5 rounded-(--radius-sm) text-xs font-medium text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-secondary) transition-colors flex items-center justify-between"
          >
            <span>{link.label[locale]}</span>
            <ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
          </Link>
        ))}
      </div>
    </aside>
  );
}
