'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { Terminal, Copy, Check, ArrowRight, BookOpen, Sparkles, Layers, ShieldCheck } from 'lucide-react';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';

export function GuideHero() {
  const locale = useLocale();
  const { theme } = useThemeEditor();
  const primaryColor = theme?.color?.primary || 'var(--accent-primary)';
  const [copied, setCopied] = useState<string | null>(null);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <section className="py-6 sm:py-8 border-b border-[var(--border-subtle)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-[11px] font-mono text-(--text-muted) mb-2">
          {locale === 'en'
            ? 'Official Usage Guide · W3C DTCG & CSS Compliant'
            : locale === 'ja'
            ? '公式活用ガイド · W3C DTCG ＆ CSS標準準拠'
            : '공식 활용 가이드 · W3C DTCG & CSS 표준 준수'}
        </div>

        {/* Main Headline */}
        <div className="max-w-3xl space-y-2 mb-5">
          <h1 className="docs-h1">
            {locale === 'en'
              ? 'Library Usage & Integration Guide'
              : locale === 'ja'
              ? 'ライブラリ活用＆統合ガイド'
              : '라이브러리 활용 및 통합 가이드'}
          </h1>
          <p className="docs-lead">
            {locale === 'en'
              ? 'A practical guide to rapidly building consistent UI across React, Vue, and HTML using verified W3C design tokens and a single line of CSS.'
              : locale === 'ja'
              ? '検証済みのW3C標準デザイントークンとわずか1行のCSSで、React・Vue・HTMLのどこでも同じように動作するUIを素早く構築する実践ガイドです。'
              : '검증된 W3C 표준 디자인 토큰과 단 1줄의 CSS로 React, Vue, HTML 어디서든 동일하게 동작하는 UI를 빠르게 구축하는 실전 사용법을 안내합니다.'}
          </p>
        </div>

        {/* Quick Commands & CTA Buttons */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
          {/* CLI Copy 1 */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-(--bg-secondary)  text-(--text-primary) border border-(--border-subtle) shadow-md font-mono text-xs">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-(--atom-color-success)" />
              <span>npm i atomsystem</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={() => copyText('npm i atomsystem', 'npm')}
              className="p-1 h-7 w-7 text-(--text-muted) hover:text-white"
              title={locale === 'en' ? 'Copy' : locale === 'ja' ? 'コピー' : '복사하기'}
            >
              {copied === 'npm' ? <Check className="w-3.5 h-3.5 text-(--atom-color-success)" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
          </div>

          {/* CLI Copy 2 */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-(--bg-secondary)  text-(--text-primary) border border-(--border-subtle) shadow-md font-mono text-xs">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-(--accent-primary)" />
              <span>npx atomsystem init</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={() => copyText('npx atomsystem init', 'init')}
              className="p-1 h-7 w-7 text-(--text-muted) hover:text-white"
              title={locale === 'en' ? 'Copy' : locale === 'ja' ? 'コピー' : '복사하기'}
            >
              {copied === 'init' ? <Check className="w-3.5 h-3.5 text-(--atom-color-success)" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
          </div>

          {/* Blocks Link */}
          <Link
            href="/blocks"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-xs text-white shadow-md transition hover:opacity-90 active:scale-95"
            style={{ backgroundColor: primaryColor }}
          >
            <span>{locale === 'en' ? 'Explore Design Blocks' : locale === 'ja' ? 'デザインブロックを見る' : '디자인 블록 둘러보기'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
