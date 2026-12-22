'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { BlocksSidebar } from '@/components/blocks/BlocksSidebar';
import { BlockItem } from '@/lib/data/blocks';
import {
  RealtimeChartBlock,
  InteractiveChatBlock,
  CardListBlock,
  SliderShowcaseBlock,
  PricingPlanBlock,
  MetricStatsBlock,
  FileExplorerBlock,
} from '@/components/blocks';
import { Button } from '@/components/ui';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import { useI18n } from '@/lib/i18n';
import {
  Terminal,
  Copy,
  Check,
  Monitor,
  Tablet,
  Smartphone,
  Code2,
  Sparkles,
  Layers,
  ArrowLeft,
  ChevronRight,
  Sliders,
  ExternalLink,
} from 'lucide-react';

interface BlockDetailPageContentProps {
  block: BlockItem;
}

export function BlockDetailPageContent({ block }: BlockDetailPageContentProps) {
  const { locale } = useI18n();
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [codeTab, setCodeTab] = useState<'react' | 'html'>('react');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  const cliCommand = `npx atomsystem add ${block.id}`;

  const handleCopyCode = () => {
    const code = codeTab === 'react' ? block.codeSnippets.react : block.codeSnippets.htmlCss;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyCli = () => {
    navigator.clipboard.writeText(cliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const getViewportMaxWidth = () => {
    switch (viewport) {
      case 'mobile':
        return 'atom-u-max-w-390px';
      case 'tablet':
        return 'atom-u-max-w-768px';
      default:
        return 'atom-u-max-w-full';
    }
  };

  const renderBlock = () => {
    switch (block.id) {
      case 'realtime-chart':
        return <RealtimeChartBlock locale={locale} />;
      case 'interactive-chat':
        return <InteractiveChatBlock locale={locale} />;
      case 'card-list':
        return <CardListBlock locale={locale} />;
      case 'interactive-slider':
        return <SliderShowcaseBlock locale={locale} />;
      case 'pricing-table':
        return <PricingPlanBlock locale={locale} />;
      case 'metric-stats':
        return <MetricStatsBlock locale={locale} />;
      case 'file-explorer':
        return <FileExplorerBlock locale={locale} />;
      default:
        return null;
    }
  };

  return (
    <div className="atom-u-min-h-screen atom-u-bg-bg-primary atom-u-text-text-primary atom-u-flex atom-u-flex-col atom-u-font-sans atom-u-transition-colors">
      <Header />

      <div className="atom-u-flex-1 atom-u-flex atom-u-max-w-1600px atom-u-w-full atom-u-mx-auto atom-u-overflow-hidden">
        {/* 1. Left Docs Sidebar */}
        <div className="atom-u-hidden atom-u-lg-block atom-u-h-calc-100vh-45px atom-u-sticky atom-u-top-11">
          <BlocksSidebar activeId={block.id} />
        </div>

        {/* 2. Main Content Area */}
        <main id="main-content" tabIndex={-1} className="atom-u-flex-1 atom-u-p-5 atom-u-sm-p-8 atom-u-lg-p-10 atom-u-overflow-y-auto atom-u-max-w-5xl">
          {/* Breadcrumb */}
          <div className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-text-xs atom-u-text-text-secondary atom-u-mb-4">
            <Link href="/blocks" className="atom-u-hover-text-text-primary atom-u-transition-colors">
              Blocks
            </Link>
            <ChevronRight className="atom-u-w-3 atom-u-h-3 atom-u-opacity-40" />
            <span className="atom-u-capitalize">{block.category}</span>
            <ChevronRight className="atom-u-w-3 atom-u-h-3 atom-u-opacity-40" />
            <span className="atom-u-text-text-primary atom-u-font-semibold">{block.id}</span>
          </div>

          {/* Header & Meta */}
          <div className="atom-u-space-y-3 atom-u-mb-8">
            <div className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-2">
              <h1 className="atom-u-text-2xl atom-u-sm-text-3xl atom-u-font-bold atom-u-tracking-tight atom-u-text-text-primary">
                {block.title}
              </h1>
              <span className="atom-u-font-mono atom-u-text-xs atom-u-px-2 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-text-text-secondary atom-u-border atom-u-border-border-subtle">
                {block.badge}
              </span>
            </div>
            <p className="atom-u-text-sm atom-u-sm-text-base atom-u-text-text-secondary atom-u-leading-relaxed">
              {block.summary}
            </p>

            {/* CLI Install Box */}
            <div className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-pt-2">
              <div className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-px-3 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-font-mono atom-u-text-xs atom-u-text-text-primary">
                <Terminal className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                <span>{cliCommand}</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyCli}
                className="atom-u-text-xs atom-u-flex atom-u-items-center atom-u-gap-1"
              >
                {copiedCli ? <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success" /> : <Copy className="atom-u-w-3-5 atom-u-h-3-5" />}
                <span>{copiedCli ? (locale === 'en' ? 'Copied' : locale === 'ja' ? 'コピー済' : '복사됨') : (locale === 'en' ? 'Copy' : locale === 'ja' ? 'コピー' : '복사')}</span>
              </Button>
            </div>
          </div>

          {/* Live Interactive Preview Container */}
          <section className="atom-u-space-y-3 atom-u-mb-10">
            <div className="atom-u-flex atom-u-items-center atom-u-justify-between">
              <h2 className="atom-u-text-xs atom-u-font-semibold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-secondary">
                {locale === 'en' ? 'Live Interactive Preview' : locale === 'ja' ? 'ライブプレビュー' : '라이브 인터랙티브 프리뷰'}
              </h2>

              {/* Viewport Resizer Controls */}
              <div className="atom-u-hidden atom-u-sm-flex atom-u-items-center atom-u-gap-0-5 atom-u-bg-bg-secondary atom-u-p-0-5 atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle">
                <Button
                  variant={viewport === 'desktop' ? 'primary' : 'ghost'}
                  size="sm"
                  isIconOnly
                  onClick={() => setViewport('desktop')}
                  className="atom-u-p-1 atom-u-h-auto"
                  title="Desktop 100%"
                >
                  <Monitor className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
                <Button
                  variant={viewport === 'tablet' ? 'primary' : 'ghost'}
                  size="sm"
                  isIconOnly
                  onClick={() => setViewport('tablet')}
                  className="atom-u-p-1 atom-u-h-auto"
                  title="Tablet 768px"
                >
                  <Tablet className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
                <Button
                  variant={viewport === 'mobile' ? 'primary' : 'ghost'}
                  size="sm"
                  isIconOnly
                  onClick={() => setViewport('mobile')}
                  className="atom-u-p-1 atom-u-h-auto"
                  title="Mobile 390px"
                >
                  <Smartphone className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
              </div>
            </div>

            {/* Clean White Preview Box */}
            <div className="atom-u-p-4 atom-u-sm-p-6 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-flex atom-u-justify-center atom-u-items-center">
              <div className={`atom-u-w-full atom-u-transition-all atom-u-duration-300 atom-u-mx-auto ${getViewportMaxWidth()}`}>
                {renderBlock()}
              </div>
            </div>
          </section>

          {/* Code Snippets Section (Right after Preview for Developer Ergonomics) */}
          <section className="atom-u-space-y-3 atom-u-mb-10">
            <div className="atom-u-flex atom-u-items-center atom-u-justify-between">
              <h2 className="atom-u-text-xs atom-u-font-semibold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-secondary">
                {locale === 'en' ? 'Source Code (Installation & Usage)' : locale === 'ja' ? 'ソースコード (Installation & Usage)' : '소스 코드 (Installation & Usage)'}
              </h2>

              <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
                <div className="atom-u-flex atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-p-0-5 atom-u-bg-bg-secondary atom-u-text-xs">
                <Button
                  variant={codeTab === 'react' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setCodeTab('react')}
                  className="atom-u-px-2-5 atom-u-py-1 atom-u-text-xs"
                >
                  React / Next.js
                </Button>
                <Button
                  variant={codeTab === 'html' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setCodeTab('html')}
                  className="atom-u-px-2-5 atom-u-py-1 atom-u-text-xs"
                >
                  HTML & CSS
                </Button>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyCode}
                  className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-text-xs"
                >
                  {copiedCode ? (
                    <>
                      <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success" />
                      <span className="atom-u-text-color-success atom-u-font-semibold">{locale === 'en' ? 'Copied' : locale === 'ja' ? 'コピー済' : '복사됨'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />
                      <span>{locale === 'en' ? 'Copy Code' : locale === 'ja' ? 'コードコピー' : '코드 복사'}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-overflow-hidden">
              <div className="atom-u-px-4 atom-u-py-2 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-text-xs atom-u-font-mono atom-u-text-text-secondary atom-u-flex atom-u-justify-between atom-u-items-center">
                <span>{codeTab === 'react' ? `${block.id}.tsx` : `${block.id}.html`}</span>
                <span>Zero-Runtime CSS Tokens</span>
              </div>
              <CodeHighlight
                code={codeTab === 'react' ? block.codeSnippets.react : block.codeSnippets.htmlCss}
                language={codeTab === 'react' ? 'tsx' : 'html'}
                className="atom-u-p-4 atom-u-max-h-460px"
              />
            </div>
          </section>

          {/* Lego Assembly Pipeline: Components & Tokens & Template */}
          <section className="atom-u-space-y-3 atom-u-mb-10">
            <h2 className="atom-u-text-xs atom-u-font-semibold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-secondary">
              {locale === 'en'
                ? 'Lego Assembly (Token → Component → Block → Template)'
                : locale === 'ja'
                ? 'レゴ組み立て構造 (Token → Component → Block → Template)'
                : '레고 조립 구조 (Token → Component → Block → Template)'}
            </h2>

            <div className="atom-u-grid atom-u-grid-cols-1 atom-u-md-grid-cols-3 atom-u-gap-3 atom-u-text-xs">
              {/* 1. Tokens Used */}
              <div className="atom-u-p-4 atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-flex atom-u-flex-col atom-u-justify-between">
                <div>
                  <div className="atom-u-font-semibold atom-u-text-text-primary atom-u-mb-0-5">
                    {locale === 'en' ? 'Tokens Used' : locale === 'ja' ? '使用トークン (Tokens)' : '주입된 토큰 (Tokens)'}
                  </div>
                  <p className="atom-u-text-11px atom-u-text-text-secondary atom-u-mb-2-5">
                    {locale === 'en' ? 'Source of radius, spacing, and color' : locale === 'ja' ? '角丸・余白・カラーのソース' : '블록의 곡률, 간격, 컬러의 원천'}
                  </p>
                  <div className="atom-u-flex atom-u-flex-wrap atom-u-gap-1">
                    {block.tokensUsed.map((token) => (
                      <span key={token} className="atom-u-font-mono atom-u-text-11px atom-u-px-1-5 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-text-text-secondary">
                        {token}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Components Used */}
              <div className="atom-u-p-4 atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-flex atom-u-flex-col atom-u-justify-between">
                <div>
                  <div className="atom-u-font-semibold atom-u-text-text-primary atom-u-mb-0-5">
                    {locale === 'en' ? 'Components Used' : locale === 'ja' ? '構成コンポーネント (Components)' : '조합된 컴포넌트 (Components)'}
                  </div>
                  <p className="atom-u-text-11px atom-u-text-text-secondary atom-u-mb-2-5">
                    {locale === 'en' ? 'Atomic primitives inside this block' : locale === 'ja' ? 'ブロックを構成する基本コンポーネント' : '블록을 구성하는 기초 레고 피스'}
                  </p>
                  <div className="atom-u-flex atom-u-flex-wrap atom-u-gap-1-5">
                    {block.componentsUsed.map((comp) => (
                      <Link
                        key={comp}
                        href={`/components/${comp.toLowerCase()}`}
                        className="atom-u-font-mono atom-u-text-xs atom-u-font-medium atom-u-text-text-primary atom-u-hover-underline"
                      >
                        .{comp}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Template Usage */}
              <div className="atom-u-p-4 atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-flex atom-u-flex-col atom-u-justify-between">
                <div>
                  <div className="atom-u-font-semibold atom-u-text-text-primary atom-u-mb-0-5">
                    {locale === 'en' ? 'Template Usage' : locale === 'ja' ? '連携テンプレート (Template)' : '결합 템플릿 (Template)'}
                  </div>
                  <p className="atom-u-text-11px atom-u-text-text-secondary atom-u-mb-2-5">
                    {locale === 'en' ? 'Target screen where this block fits' : locale === 'ja' ? 'このブロックが組み込まれる画面' : '이 블록이 꽂히는 실제 화면'}
                  </p>
                  <div className="atom-u-text-xs atom-u-text-text-secondary atom-u-leading-relaxed">
                    {block.templateUsage}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Features & Key Specs Section */}
          <section className="atom-u-space-y-3 atom-u-mb-12">
            <h2 className="atom-u-text-xs atom-u-font-semibold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-secondary">
              {locale === 'en' ? 'Features & Accessibility (A11y)' : locale === 'ja' ? '主要機能＆アクセシビリティ (Features & A11y)' : '핵심 설계 기능 및 접근성 (Features & A11y)'}
            </h2>
            <ul className="atom-u-space-y-1-5 atom-u-p-4 atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-text-xs atom-u-text-text-secondary">
              {block.features.map((f, i) => (
                <li key={i} className="atom-u-flex atom-u-items-start atom-u-gap-2">
                  <span className="atom-u-text-text-muted atom-u-select-none">•</span>
                  <span className="atom-u-leading-relaxed">{f}</span>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}
