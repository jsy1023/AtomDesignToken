import React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/Header';
import { GuideDocsSidebar } from '@/components/guide/GuideDocsSidebar';
import { GuideGettingStarted } from '@/components/guide/GuideGettingStarted';
import { GuideAgentMechanism } from '@/components/guide/GuideAgentMechanism';
import { GuideBestPractices } from '@/components/guide/GuideBestPractices';
import { GuideFrameworkTabs } from '@/components/guide/GuideFrameworkTabs';
import { GuideLocalStudioSection } from '@/components/guide/GuideLocalStudioSection';
import { GuideInteractivePlayground } from '@/components/guide/GuideInteractivePlayground';
import { withLocalizedAlternates } from '@/lib/i18n/socialMetadata';
import { GuideRoleOnboarding } from '@/components/guide/GuideRoleOnboarding';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return withLocalizedAlternates({
    title:
      locale === 'en'
        ? 'Docs & Getting Started | AtomSystem'
        : locale === 'ja'
        ? 'Docs & はじめる | AtomSystem'
        : 'Docs & 시작하기 | AtomSystem',
    description:
      locale === 'en'
        ? 'Official AtomSystem documentation: 3-minute setup guide, CLI reference, AI agent integration, and Local Studio.'
        : locale === 'ja'
        ? '3分インストールガイド、CLIリファレンス、AIエージェント連携、ローカルStudioまでのAtomSystem公式ドキュメント。'
        : '3분 설치 가이드, CLI 레퍼런스, AI 에이전트 연동, 로컬 스튜디오까지 AtomSystem 공식 문서.',
  }, locale, 'guide');
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale) {
    setRequestLocale(locale);
  }
  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 flex gap-8 items-start">
        {/* Left Sticky Docs Sidebar */}
        <GuideDocsSidebar />

        {/* Main Docs Content */}
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0">
          <GuideGettingStarted />

          <div id="role-onboarding" className="scroll-mt-20">
            <GuideRoleOnboarding />
          </div>

          <div id="local-studio" className="scroll-mt-20">
            <GuideLocalStudioSection />
          </div>

          <div id="ai-mechanism" className="scroll-mt-20">
            <GuideAgentMechanism />
          </div>

          <div id="frameworks" className="scroll-mt-20">
            <GuideFrameworkTabs />
          </div>

          <div id="playground" className="scroll-mt-20">
            <GuideInteractivePlayground />
          </div>

          <div id="principles" className="scroll-mt-20">
            <GuideBestPractices />
          </div>
        </main>
      </div>

      <footer className="border-t border-(--border-subtle) py-8 text-center text-xs text-(--text-secondary)">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="font-bold text-(--text-primary)">AtomSystem</span> — Agent-Driven Universal Design Token &amp; UI System
          </div>
          <div className="flex gap-4">
            <span>W3C DTCG Format</span>
            <span>•</span>
            <span>Zero-Runtime CSS</span>
            <span>•</span>
            <span>Framework Agnostic</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
