'use client';

import React, { useState } from 'react';
import { Button, Input, Badge, Card } from '@/components/ui';
import { Play, Sparkles, Check, Copy, Sliders, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useI18n } from '@/lib/i18n';

export function GuideInteractivePlayground() {
  const { locale } = useI18n();
  const { theme } = useThemeEditor();
  const primaryColor = theme?.color?.primary || 'var(--accent-primary)';

  const [btnState, setBtnState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [inputValue, setInputValue] = useState('');
  const [copiedClass, setCopiedClass] = useState<string | null>(null);

  const handleTestClick = () => {
    setBtnState('loading');
    setTimeout(() => {
      setBtnState('success');
      setTimeout(() => setBtnState('idle'), 2000);
    }, 800);
  };

  const copyClass = (className: string) => {
    navigator.clipboard.writeText(className);
    setCopiedClass(className);
    setTimeout(() => setCopiedClass(null), 2000);
  };

  return (
    <section className="py-14 md:py-20 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
      <div className="max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-(--atom-color-success)/10 text-(--atom-color-success) dark:text-(--atom-color-success) mb-3">
              Interactive Preview
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-(--text-primary)  tracking-tight">
              {locale === 'en'
                ? 'Live Semantic Class Playground'
                : locale === 'ja'
                ? 'セマンティッククラス リアルタイム体験'
                : '표준 시멘틱 클래스 실시간 체험'}
            </h2>
            <p className="text-sm sm:text-base text-(--text-secondary) dark:text-(--text-muted) mt-2">
              {locale === 'en'
                ? 'Test interactive component states and copy semantic `.atom-*` classes.'
                : locale === 'ja'
                ? 'コンポーネントのインタラクションを試し、`.atom-*` クラスをコピーできます。'
                : '우측 상단 테마 에디터에서 브랜드 컬러를 바꾸면 아래 컴포넌트들에 즉시 실시간 주입됩니다.'}
            </p>
          </div>

          <Link
            href="/components"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-(--accent-primary) dark:text-(--accent-primary) hover:underline shrink-0"
          >
            <span>{locale === 'en' ? 'Browse All Components' : locale === 'ja' ? 'コンポーネント一覧を見る' : '전체 컴포넌트 갤러리 보기'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Playground Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Buttons & Badges */}
          <div className="rounded-3xl p-6 border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-(--text-primary) ">
                  {locale === 'en' ? 'Buttons & Badges' : locale === 'ja' ? 'ボタン＆バッジセット' : '버튼 및 뱃지 세트'}
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyClass('.atom-btn.atom-btn-primary')}
                  className="text-[10px] text-(--text-muted) hover:text-(--text-secondary) flex items-center gap-1 font-mono h-auto p-0"
                  title="Copy class"
                >
                  {copiedClass === '.atom-btn.atom-btn-primary' ? <Check className="w-3 h-3 text-(--atom-color-success)" /> : <Copy className="w-3 h-3" />}
                  .atom-btn
                </Button>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">{locale === 'en' ? 'Primary' : locale === 'ja' ? '基本バッジ' : '기본 뱃지'}</Badge>
                  <Badge variant="success">{locale === 'en' ? 'Success' : locale === 'ja' ? '成功' : '성공'}</Badge>
                  <Badge variant="warning">{locale === 'en' ? 'Warning' : locale === 'ja' ? '注意' : '주의'}</Badge>
                </div>

                <div className="flex flex-col gap-2.5">
                  <Button
                    variant="primary"
                    onClick={handleTestClick}
                    disabled={btnState === 'loading'}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    {btnState === 'loading' && <span className="animate-spin text-xs">⏳</span>}
                    {btnState === 'success' && <Check className="w-4 h-4 text-white" />}
                    <span>
                      {btnState === 'idle' && (locale === 'en' ? 'Click Primary Button' : locale === 'ja' ? 'Primaryボタンをクリック' : 'Primary 버튼 클릭해보기')}
                      {btnState === 'loading' && (locale === 'en' ? 'Processing...' : locale === 'ja' ? '処理中...' : '처리 중...')}
                      {btnState === 'success' && (locale === 'en' ? 'Success!' : locale === 'ja' ? '完了！' : '작동 성공!')}
                    </span>
                  </Button>

                  <Button variant="secondary" className="w-full">{locale === 'en' ? 'Secondary Button' : locale === 'ja' ? 'Secondaryボタン' : 'Secondary 버튼'}</Button>
                  <Button variant="outline" className="w-full">{locale === 'en' ? 'Outline Button' : locale === 'ja' ? 'Outlineボタン' : 'Outline 버튼'}</Button>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-[var(--border-subtle)] text-[11px] text-(--text-muted)">
              {locale === 'en' ? 'Micro-interactions and radius tokens applied automatically' : locale === 'ja' ? 'クリック時のマイクロインタラクションと角丸トークンが自動適用されます' : '클릭 시 능동적 마이크로 인터랙션 및 라운딩 자동 적용'}
            </div>
          </div>

          {/* Card 2: Interactive Input & Form */}
          <div className="rounded-3xl p-6 border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-(--text-primary) ">
                  {locale === 'en' ? 'Inputs & Form Controls' : locale === 'ja' ? '入力＆フォームコントロール' : '인풋 & 폼 컨트롤'}
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyClass('.atom-input')}
                  className="text-[10px] text-(--text-muted) hover:text-(--text-secondary) flex items-center gap-1 font-mono h-auto p-0"
                  title="Copy class"
                >
                  {copiedClass === '.atom-input' ? <Check className="w-3 h-3 text-(--atom-color-success)" /> : <Copy className="w-3 h-3" />}
                  .atom-input
                </Button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-(--text-secondary) mb-1">
                    {locale === 'en' ? 'Project Name' : locale === 'ja' ? 'プロジェクト名入力' : '프로젝트명 입력'}
                  </label>
                  <Input
                    type="text"
                    value={inputValue}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
                    placeholder={locale === 'en' ? 'e.g. Pay Dashboard' : locale === 'ja' ? '例: Pay Dashboard クローン' : '예: Pay Dashboard 클론'}
                    className="w-full"
                  />
                </div>

                <div className="p-3 rounded-xl bg-(--bg-secondary)/60 /40 text-xs text-(--text-secondary) ">
                  <span className="font-semibold block mb-0.5">{locale === 'en' ? 'Current Value:' : locale === 'ja' ? '入力された値:' : '입력된 값:'}</span>
                  <span className="font-mono text-(--accent-primary) dark:text-(--accent-primary)">
                    {inputValue || (locale === 'en' ? '(Waiting for input)' : locale === 'ja' ? '(入力待ち)' : '(입력 대기 중)')}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-[var(--border-subtle)] text-[11px] text-(--text-muted)">
              {locale === 'en' ? 'Automatic brand-color focus ring animation' : locale === 'ja' ? 'フォーカス時にブランドカラーのリングアニメーションが動作します' : '포커스 시 브랜드 컬러 링(Ring) 자동 애니메이션'}
            </div>
          </div>

          {/* Card 3: Interactive Card Container */}
          <div className="atom-card atom-card-interactive p-6 flex flex-col justify-between cursor-pointer group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="atom-badge atom-badge-primary text-[10px]">
                  .atom-card-interactive
                </span>
                <Sparkles className="w-4 h-4 text-(--atom-color-warning)" />
              </div>

              <h4 className="atom-title-3 mb-2 group-hover:text-(--accent-primary) dark:group-hover:text-(--accent-primary) transition-colors">
                {locale === 'en' ? 'Interactive Card Container' : locale === 'ja' ? 'インタラクティブカードコンテナ' : '인터랙티브 카드 컨테이너'}
              </h4>
              <p className="atom-body-2 text-(--text-secondary) dark:text-(--text-muted) text-xs leading-relaxed">
                {locale === 'en'
                  ? 'Hovering triggers smooth elevation shadow and border highlight with a single semantic class.'
                  : locale === 'ja'
                  ? 'ホバー時に滑らかなシャドウ上昇とボーダーハイライトが発動します。追加CSSなしでクラス1つで完成します。'
                  : '마우스를 올리면 부드러운 섀도우 상승과 테두리 하이라이트가 발동됩니다. 추가 CSS 코딩 없이 클래스 하나로 완성됩니다.'}
              </p>
            </div>

            <div className="mt-6 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-(--text-muted)">
              <span>{locale === 'en' ? 'Built-in hover interaction' : locale === 'ja' ? 'ホバーインタラクション内蔵' : '호버 인터랙션 내장'}</span>
              <span className="font-mono text-(--accent-primary) font-bold">Hover Me →</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
