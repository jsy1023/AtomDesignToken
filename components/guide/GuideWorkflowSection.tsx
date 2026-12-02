'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui';
import { DownloadCloud, Sliders, CheckCircle, Copy, Check, ArrowRight, HelpCircle } from 'lucide-react';
import Link from 'next/link';
import { WORKFLOW_STEPS } from '@/lib/data/libraryGuideData';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';

const WORKFLOW_ICONS: Record<string, React.ReactNode> = {
  DownloadCloud: <DownloadCloud className="w-6 h-6" />,
  Sliders: <Sliders className="w-6 h-6" />,
  CheckCircle: <CheckCircle className="w-6 h-6" />,
};

export function GuideWorkflowSection() {
  const locale = useLocale();
  const { theme } = useThemeEditor();
  const primaryColor = theme?.color?.primary || 'var(--accent-primary)';
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCommand = (cmd: string, idx: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(idx);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  return (
    <section className="py-14 md:py-20 bg-[var(--bg-primary)]">
      <div className="max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 mb-3">
            Quick 3-Steps
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-(--text-primary)  tracking-tight mb-4">
            {locale === 'en'
              ? '3-Step Library Adoption Roadmap'
              : locale === 'ja'
              ? '3ステップで完了するライブラリ導入ロードマップ'
              : '3단계로 끝내는 라이브러리 도입 로드맵'}
          </h2>
          <p className="text-sm sm:text-base text-(--text-secondary) dark:text-(--text-muted)">
            {locale === 'en'
              ? 'Deploy token-based UI into your production project in just 3 minutes without complex configuration.'
              : locale === 'ja'
              ? '複雑な環境設定なしで、わずか3分で実務プロジェクトにトークンベースのUIを展開できます。'
              : '복잡한 환경설정 없이 단 3분 만에 실무 프로젝트에 토큰 기반 UI를 배포할 수 있습니다.'}
          </p>
        </div>

        {/* 3 Steps Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {WORKFLOW_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="relative rounded-3xl p-6 sm:p-7 border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="text-3xl font-black text-(--text-secondary) dark:text-neutral-700 font-mono">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-(--accent-primary)/10 text-(--accent-primary) dark:text-(--accent-primary)">
                    {item.badge}
                  </span>
                </div>

                <div 
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-4 shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  {WORKFLOW_ICONS[item.icon] || <CheckCircle className="w-6 h-6" />}
                </div>

                <h3 className="text-lg font-bold text-(--text-primary)  mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-(--text-secondary) dark:text-(--text-muted) leading-relaxed mb-6">
                  {item.desc}
                </p>
              </div>

              {item.command && (
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-(--bg-secondary) text-(--text-primary) text-xs font-mono">
                    <span className="truncate">{item.command}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      isIconOnly
                      onClick={() => copyCommand(item.command!, item.step)}
                      className="shrink-0 p-1 h-6 w-6 text-(--text-muted) hover:text-white"
                      title={locale === 'en' ? 'Copy command' : locale === 'ja' ? 'コマンドをコピー' : '명령어 복사'}
                    >
                      {copiedCmd === item.step ? (
                        <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* FAQ & Closing Banner */}
        <div className="rounded-3xl p-8 sm:p-10 border border-(--border-subtle) bg-(--bg-primary) text-(--text-primary) shadow-2xl relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-(--accent-primary) uppercase tracking-wider mb-3">
              <HelpCircle className="w-4 h-4" />
              {locale === 'en' ? 'Frequently Asked Questions (FAQ)' : locale === 'ja' ? 'よくある質問 (FAQ)' : '자주 묻는 질문 (FAQ)'}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-(--text-primary) mb-4">
              {locale === 'en'
                ? '"What if it conflicts with our existing project styles?"'
                : locale === 'ja'
                ? '「既存の社内プロジェクトのスタイルと競合しませんか？」'
                : '"기존 사내 프로젝트의 스타일과 충돌하면 어쩌죠?"'}
            </h3>
            <p className="text-sm text-(--text-secondary) leading-relaxed mb-6">
              {locale === 'en' ? (
                <>
                  Every CSS class in AtomSystem is strictly namespaced with the <code className="font-mono text-(--accent-primary)">.atom-*</code> prefix, so it never collides with existing Bootstrap or Tailwind styles. You can safely adopt it screen by screen.
                </>
              ) : locale === 'ja' ? (
                <>
                  AtomSystemのすべてのCSSクラスは <code className="font-mono text-(--accent-primary)">.atom-*</code> プレフィックスで厳密に名前空間が分離されており、既存のBootstrapやTailwindスタイルと競合しません。必要な画面から段階的に安全に導入できます。
                </>
              ) : (
                <>
                  AtomSystem의 모든 CSS 클래스는 <code className="font-mono text-(--accent-primary)">.atom-*</code> 접두사로 엄격히 네임스페이스 격리되어 있으며, 기존 부트스트랩이나 Tailwind 스타일과 전혀 충돌하지 않습니다. 점진적으로 필요한 화면부터 안전하게 도입할 수 있습니다.
                </>
              )}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/tokens"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-(--accent-primary) text-white hover:opacity-90 transition"
              >
                <span>{locale === 'en' ? 'Explore Token Catalog' : locale === 'ja' ? 'トークンカタログを見る' : '토큰 카탈로그 탐색'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/blocks"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-(--bg-secondary) hover:bg-(--bg-primary) text-(--text-primary) transition border border-(--border-strong)"
              >
                <span>{locale === 'en' ? 'View Design Blocks' : locale === 'ja' ? 'デザインブロックを見る' : '디자인 블록 보기'}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
