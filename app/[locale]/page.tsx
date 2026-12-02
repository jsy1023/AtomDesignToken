'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Header } from '@/components/Header';
import {
  Badge,
  Button,
  Card,
  Input,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useI18n } from '@/lib/i18n';
import { useIsLocalHost } from '@/lib/hooks/useIsLocalHost';
import { BRAND_PRESETS } from '@/lib/data/tokens';
import {
  Copy,
  Check,
  ArrowRight,
  Palette,
  Layers,
  BookOpen,
  Code2,
  ExternalLink,
  Box,
  Sliders,
  Terminal,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';

type WorkflowTab = 'init' | 'use' | 'refactor';

const RADIUS_OPTIONS = ['4px', '8px', '12px', '9999px'];

export default function Home() {
  const locale = useLocale();
  const { theme, colorMode, toggleColorMode, updateColor, updateBorderRadius } = useThemeEditor();
  const { t } = useI18n();
  const { isLocalHost } = useIsLocalHost();

  const brandColor = theme?.color?.primary || 'var(--accent-primary)';
  const radius = theme?.borderRadius || '8px';

  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowTab>('init');
  const [previewEmail, setPreviewEmail] = useState('');

  const copyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  const initComment =
    locale === 'en'
      ? '# Now ask Cursor / Claude:\n"Build a payment confirmation modal using tokens.json and @/components/ui"'
      : locale === 'ja'
      ? '# Cursor / Claude にこう指示してみてください:\n"tokens.json を基準に決済確認モーダルを @/components/ui で作って"'
      : '# 이제 Cursor / Claude에게 이렇게 말해보세요:\n"tokens.json 기준으로 결제 확인 모달을 @/components/ui 로 만들어줘"';

  const initSnippet = `$ npx atomsystem init

  ✓ Universal AI Guide   -> AGENTS.md
  ✓ Claude Code Rules    -> CLAUDE.md
  ✓ Cursor Rules         -> .cursorrules
  ✓ Agent Skill          -> .agents/skills/atomsystem/SKILL.md
  ✓ Unified Token SSOT   -> tokens/tokens.json
  ✓ Zero-Runtime CSS     -> css/atom-ui.css

${initComment}`;

  const useOptionAComment =
    locale === 'en'
      ? '// Option A: Copy source via CLI (Full customization)'
      : locale === 'ja'
      ? '// 方法A: CLIでソースをコピー (自由なカスタマイズ)'
      : '// 방식 A: CLI로 내 프로젝트에 소스 복사 (자유로운 커스텀)';

  const useOptionBComment =
    locale === 'en'
      ? '// Option B: Import from NPM package (Fast setup)'
      : locale === 'ja'
      ? '// 方法B: NPMパッケージから直接import (スピーディな導入)'
      : '// 방식 B: NPM 패키지에서 바로 import (빠른 도입)';

  const useButtonLabel =
    locale === 'en' ? 'Get Started' : locale === 'ja' ? '始める' : '시작하기';

  const useSnippet = `${useOptionAComment}
$ npx atomsystem add button
$ npx atomsystem add realtime-chart

import { Button } from '@/components/ui';

${useOptionBComment}
import 'atomsystem/css/atom-ui.css';
import { Button, Card, Badge } from 'atomsystem';

export function Example() {
  return (
    <Card className="p-4 bg-(--bg-primary) border border-(--border-subtle)">
      <Badge variant="primary">LIVE</Badge>
      <Button variant="primary" className="mt-3">${useButtonLabel}</Button>
    </Card>
  );
}`;

  /* atom-ignore-start */
  const refactorBeforeComment =
    locale === 'en'
      ? '// ❌ Before: Ad-hoc hardcoded styles from AI'
      : locale === 'ja'
      ? '// ❌ Before: AIが生成した任意のハードコーディング'
      : '// ❌ Before: AI가 만든 임의 하드코딩';

  const refactorMidComment =
    locale === 'en'
      ? '// After running $ npx atomsystem refactor --fix ➔'
      : locale === 'ja'
      ? '// $ npx atomsystem refactor --fix 実行後 ➔'
      : '// $ npx atomsystem refactor --fix 실행 후 ➔';

  const refactorAfterComment =
    locale === 'en'
      ? '// ✅ After: 100% Semantic Tokens'
      : locale === 'ja'
      ? '// ✅ After: 100% セマンティックトークンへ自動置換'
      : '// ✅ After: 100% 시맨틱 토큰 자동 치환';

  const refactorLabel =
    locale === 'en' ? 'Save' : locale === 'ja' ? '保存する' : '저장하기';

  const refactorSnippet = `${refactorBeforeComment}
<div className="bg-[#3182f6] text-white p-[13px] rounded-[7px]">
  ${refactorLabel}
</div>

${refactorMidComment}

${refactorAfterComment}
<div className="bg-(--accent-primary) text-(--text-primary) p-(--space-3) rounded-(--radius)">
  ${refactorLabel}
</div>`;
  /* atom-ignore-end */

  const directoryLinks = [
    {
      title: locale === 'en' ? 'Docs & CLI Guide' : locale === 'ja' ? 'Docs & CLI ガイド' : 'Docs & 설치 가이드',
      desc: locale === 'en' ? '3-min setup, CLI reference & AI rules' : locale === 'ja' ? '3分セットアップ・CLIリファレンス' : '3분 설치, CLI 명령어 사전, AI 연동법',
      href: '/guide',
      icon: BookOpen,
    },
    {
      title: locale === 'en' ? 'UI Components' : locale === 'ja' ? 'UI コンポーネント' : 'UI 컴포넌트 (35종)',
      desc: locale === 'en' ? 'Accessible primitives with live preview' : locale === 'ja' ? 'アクセシブルな標準コンポーネント' : '라이브 프리뷰, 코드 복사, Props 명세',
      href: '/components/button',
      icon: Layers,
    },
    {
      title: locale === 'en' ? 'Design Blocks' : locale === 'ja' ? 'デザインブロック' : '디자인 블록 (7종)',
      desc: locale === 'en' ? 'Charts, AI chat, pricing & file explorer' : locale === 'ja' ? 'チャート・チャット・料金表ブロック' : '차트, AI 챗, 요금제, KPI 완성형 모듈',
      href: '/blocks',
      icon: Box,
    },
    {
      title: locale === 'en' ? 'Design Tokens' : locale === 'ja' ? 'デザイントークン' : '디자인 토큰 명세',
      desc: locale === 'en' ? 'W3C DTCG colors, spacing, radius & JSON' : locale === 'ja' ? 'W3C DTCG カラー・余白・JSON' : 'W3C DTCG 색상·여백·곡률 변수 & JSON',
      href: '/tokens',
      icon: Palette,
    },
    {
      title: locale === 'en' ? 'UX Patterns' : locale === 'ja' ? 'UX パターン' : 'UX 인터랙션 패턴',
      desc: locale === 'en' ? 'Verified workflows & anti-pattern checks' : locale === 'ja' ? '実務UXパターン＆チェックリスト' : '대시보드·폼·결제 실무 패턴 체크리스트',
      href: '/patterns',
      icon: Code2,
    },
    {
      title: locale === 'en' ? 'Local Studio' : locale === 'ja' ? 'ローカル Studio' : '로컬 스튜디오 GUI',
      desc: locale === 'en' ? 'Edit tokens visually at localhost:4000' : locale === 'ja' ? 'localhost:4000で視覚的に編集' : '브라우저에서 색상·곡률 편집 후 즉시 저장',
      href: '/studio',
      icon: Sliders,
    },
  ];

  const visibleDirectoryLinks = directoryLinks.filter(
    (item) => isLocalHost || (item.href !== '/tokens' && item.href !== '/patterns')
  );

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col justify-between transition-colors">
      <Header brandColor={brandColor} />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex-1 flex flex-col gap-12 sm:gap-16">
        {/* 1. Hero: Clear Value Prop + Direct Action */}
        <section className="space-y-5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-(--text-muted)">
            <Badge variant="primary">atomsystem v0.15.2</Badge>
            <span>·</span>
            <a
              href="https://www.designtokens.org/tr/2025.10/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-(--text-primary) transition-colors underline underline-offset-2"
            >
              <span>W3C DTCG 2025.10</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-(--text-primary) leading-tight">
            {locale === 'ja' ? (
              <>AIのハードコーディングを防ぐ<br />デザイントークン＆UIパッケージ</>
            ) : locale === 'en' ? (
              <>Zero-Hardcoding Design Tokens<br />&amp; Agentic UI Package</>
            ) : (
              <>AI가 하드코딩 못 하게 막아주는<br />디자인 토큰 &amp; UI 컴포넌트 패키지</>
            )}
          </h1>

          <p className="text-sm sm:text-base text-(--text-secondary) leading-relaxed max-w-2xl">
            {locale === 'ja'
              ? 'npx atomsystem init 一行で、W3C DTCGトークン・ゼロランタイムCSS・AIコーディング規約（AGENTS.md / .cursorrules）を自動構築します。'
              : locale === 'en'
              ? 'One command sets up W3C DTCG tokens, zero-runtime CSS, 35+ UI components, and AI coding rules (AGENTS.md, CLAUDE.md, .cursorrules) so humans and AI build from a single source of truth.'
              : '명령어 한 줄로 W3C DTCG 디자인 토큰, 0KB CSS, 35종 UI 컴포넌트, 그리고 AI 코딩 규칙(AGENTS.md · CLAUDE.md · .cursorrules)을 한 번에 세팅합니다.'}
          </p>

          {/* Primary CTAs */}
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <Link
              href="/guide"
              style={{ borderRadius: radius }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-(--accent-primary) text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition shadow-xs"
            >
              <span>
                {locale === 'en' ? 'Get Started in 3 Mins' : locale === 'ja' ? '3分で始める' : '3분 만에 시작하기'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/components/button"
              style={{ borderRadius: radius }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-(--bg-secondary) border border-(--border-strong) text-(--text-primary) text-xs sm:text-sm font-semibold hover:bg-(--bg-primary) transition"
            >
              <span>
                {locale === 'en' ? 'Browse Components' : locale === 'ja' ? 'コンポーネント一覧' : '컴포넌트 둘러보기'}
              </span>
            </Link>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-xs font-mono">
              <Terminal className="w-3.5 h-3.5 text-(--accent-primary)" />
              <span className="text-(--text-primary)">npx atomsystem init</span>
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                type="button"
                onClick={() => copyCommand('npx atomsystem init')}
                className="text-(--text-muted) hover:text-(--text-primary) h-6 w-6 p-0"
                title={t('common.copy', '명령어 복사')}
              >
                {copiedCmd ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
        </section>

        {/* 2. Interactive "3 Ways to Use" Showcase */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">
              {locale === 'en'
                ? 'How it works in 3 scenarios'
                : locale === 'ja'
                ? '状況別の使い方（3つのシナリオ）'
                : '어떻게 쓰나요? 상황별 3가지 사용법'}
            </h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">
              {locale === 'en'
                ? 'Pick the workflow that matches your project right now.'
                : locale === 'ja'
                ? 'プロジェクトの状況に合わせて、すぐ使える手順を確認できます。'
                : '지금 내 프로젝트 상황에 맞는 탭을 눌러 실제 명령어와 코드를 바로 확인하세요.'}
            </p>
          </div>

          <TabsList className="flex-wrap">
            <TabsTrigger active={activeWorkflow === 'init'} onClick={() => setActiveWorkflow('init')}>
              {locale === 'en'
                ? '1. New Project + AI Rules'
                : locale === 'ja'
                ? '1. 新規プロジェクト + AI規約'
                : '1. 새 프로젝트 + AI 규칙 세팅'}
            </TabsTrigger>
            <TabsTrigger active={activeWorkflow === 'use'} onClick={() => setActiveWorkflow('use')}>
              {locale === 'en'
                ? '2. Use Components & Blocks'
                : locale === 'ja'
                ? '2. コンポーネント＆ブロック利用'
                : '2. 컴포넌트 · 블록 가져다 쓰기'}
            </TabsTrigger>
            <TabsTrigger active={activeWorkflow === 'refactor'} onClick={() => setActiveWorkflow('refactor')}>
              {locale === 'en'
                ? '3. Auto-Clean Hardcoding'
                : locale === 'ja'
                ? '3. ハードコード自動クリーン'
                : '3. 기존 하드코딩 자동 청소'}
            </TabsTrigger>
          </TabsList>

          <TabsContent active={activeWorkflow === 'init'} className="p-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
              <span className="font-mono text-(--text-secondary)">
                {locale === 'en'
                  ? '$ npx atomsystem init — Provision tokens, CSS & AI rules'
                  : locale === 'ja'
                  ? '$ npx atomsystem init — トークン・CSS・AI規約を一括生成'
                  : '$ npx atomsystem init — 토큰 · CSS · AI 지침 일괄 생성'}
              </span>
              <Link href="/guide#getting-started" className="text-(--accent-primary) font-semibold hover:underline flex items-center gap-1">
                <span>{locale === 'en' ? 'Learn more' : locale === 'ja' ? '詳しく見る' : '자세히 보기'}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <CodeHighlight code={initSnippet} language="bash" className="p-4 text-xs" />
          </TabsContent>

          <TabsContent active={activeWorkflow === 'use'} className="p-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
              <span className="font-mono text-(--text-secondary)">
                {locale === 'en'
                  ? 'Supports both CLI copy (add) and NPM package import'
                  : locale === 'ja'
                  ? 'CLIソースコピー(add)とNPMパッケージimportの両方に対応'
                  : 'CLI 소스 복사(add) 또는 NPM 패키지 import 모두 지원'}
              </span>
              <Link href="/components/button" className="text-(--accent-primary) font-semibold hover:underline flex items-center gap-1">
                <span>{locale === 'en' ? 'View 35 Components' : locale === 'ja' ? '35種のコンポーネント' : '35종 컴포넌트 보기'}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <CodeHighlight code={useSnippet} language="tsx" className="p-4 text-xs" />
          </TabsContent>

          <TabsContent active={activeWorkflow === 'refactor'} className="p-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
              <span className="font-mono text-(--text-secondary)">
                {locale === 'en'
                  ? '$ npx atomsystem refactor --fix — Replace #HEX / px / Tailwind colors'
                  : locale === 'ja'
                  ? '$ npx atomsystem refactor --fix — 任意の#HEX / px / Tailwindカラーを自動置換'
                  : '$ npx atomsystem refactor --fix — 임의 #HEX / px / Tailwind 컬러 자동 치환'}
              </span>
              <Link href="/guide#cli-reference" className="text-(--accent-primary) font-semibold hover:underline flex items-center gap-1">
                <span>{locale === 'en' ? 'CLI Reference' : locale === 'ja' ? 'CLIリファレンス' : 'CLI 레퍼런스'}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <CodeHighlight code={refactorSnippet} language="tsx" className="p-4 text-xs" />
          </TabsContent>
        </section>

        {/* 3. Live Interactive Mini Theme Preview */}
        <section
          style={{ borderRadius: radius }}
          className="p-5 sm:p-7 border border-(--border-subtle) bg-(--bg-secondary)/30 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--border-subtle) pb-4">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-(--text-primary) flex items-center gap-2">
                <Sliders className="w-4 h-4 text-(--accent-primary)" />
                <span>
                  {locale === 'en'
                    ? 'Live Token Theme Preview'
                    : locale === 'ja'
                    ? 'リアルタイムトークンテーマ体験'
                    : '실시간 토큰 테마 체험 (Live Preview)'}
                </span>
              </h2>
              <p className="text-xs text-(--text-secondary)">
                {locale === 'en' ? (
                  <>
                    Change brand color and radius below to update CSS variables across the docs. In your own project, run{' '}
                    <code className="font-mono text-(--text-primary)">npx atomsystem studio</code> for the full GUI.
                  </>
                ) : locale === 'ja' ? (
                  <>
                    色と角丸を変更すると下のUIとドキュメント全体のCSS変数が即座に反映されます。ローカル環境では{' '}
                    <code className="font-mono text-(--text-primary)">npx atomsystem studio</code> でGUI編集できます。
                  </>
                ) : (
                  <>
                    색상과 곡률을 바꾸면 아래 UI와 전체 문서의 CSS 변수가 즉시 바뀝니다. 내 프로젝트에서는{' '}
                    <code className="font-mono text-(--text-primary)">npx atomsystem studio</code>로 GUI 편집이 가능합니다.
                  </>
                )}
              </p>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-(--radius-sm) bg-(--bg-primary) border border-(--border-strong) text-xs font-semibold text-(--text-primary) hover:bg-(--bg-secondary) transition shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-(--accent-primary)" />
              <span>
                {locale === 'en' ? 'Local Studio Guide' : locale === 'ja' ? 'ローカルStudioガイド' : '로컬 스튜디오 가이드'}
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Controls */}
            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-(--text-secondary) block">
                  {locale === 'en'
                    ? 'Brand Color (--accent-primary)'
                    : locale === 'ja'
                    ? 'ブランドカラー (--accent-primary)'
                    : '브랜드 컬러 (--accent-primary)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {BRAND_PRESETS.map((swatch) => (
                    <Button
                      key={swatch.id}
                      type="button"
                      size="sm"
                      variant={brandColor === swatch.brandColor ? 'primary' : 'outline'}
                      onClick={() => updateColor('primary', swatch.brandColor)}
                      className="text-xs gap-1.5 h-auto py-1.5 px-2.5"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-(--border-strong) shrink-0"
                        style={{ backgroundColor: swatch.brandColor }}
                      />
                      <span>{swatch.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-(--text-secondary) block">
                  {locale === 'en'
                    ? 'Border Radius (--radius)'
                    : locale === 'ja'
                    ? '角丸 (--radius)'
                    : '모서리 곡률 (--radius)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {RADIUS_OPTIONS.map((r) => (
                    <Button
                      key={r}
                      type="button"
                      size="sm"
                      variant={radius === r ? 'primary' : 'outline'}
                      onClick={() => updateBorderRadius(r)}
                      className="text-xs font-mono h-auto py-1 px-2.5"
                    >
                      {r === '9999px' ? 'Pill' : r}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={toggleColorMode}
                    className="text-xs gap-1.5 h-auto py-1 px-2.5"
                  >
                    {colorMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{colorMode === 'dark' ? 'Light' : 'Dark'}</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Live UI Widget */}
            <div className="lg:col-span-7">
              <Card className="p-5 space-y-4 bg-(--bg-primary)">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">Preview</Badge>
                    <span className="text-sm font-bold text-(--text-primary)">
                      {locale === 'en'
                        ? 'Invite to Workspace'
                        : locale === 'ja'
                        ? 'チームワークスペースに招待'
                        : '팀 워크스페이스 초대'}
                    </span>
                  </div>
                  <code className="text-[11px] font-mono text-(--text-muted)">
                    radius: {radius}
                  </code>
                </div>
                <Input
                  type="email"
                  placeholder="teammate@company.com"
                  value={previewEmail}
                  onChange={(e) => setPreviewEmail(e.target.value)}
                />
                <div className="flex items-center justify-end gap-2">
                  <Button variant="outline" size="sm">
                    {locale === 'en' ? 'Cancel' : locale === 'ja' ? 'キャンセル' : '취소'}
                  </Button>
                  <Button variant="primary" size="sm">
                    {locale === 'en' ? 'Send Invite' : locale === 'ja' ? '招待リンクを送信' : '초대 링크 보내기'}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* 4. Explore Directory */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-(--text-primary)">
            {locale === 'en' ? 'Explore AtomSystem' : locale === 'ja' ? 'ドキュメント＆カタログ' : '전체 문서 & 카탈로그'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleDirectoryLinks.map((item) => {
              const Icon = item.icon;
              const visibleDirectoryLinks = directoryLinks.filter(
    (item) => isLocalHost || (item.href !== '/tokens' && item.href !== '/patterns')
  );

  return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{ borderRadius: radius }}
                  className="p-4 border border-(--border-subtle) bg-(--bg-primary) hover:border-(--border-strong) transition-colors flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-(--text-primary)">
                      <Icon className="w-4 h-4 text-(--accent-primary)" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-(--text-secondary) leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div className="text-xs font-medium text-(--text-muted) group-hover:text-(--text-primary) transition-colors flex items-center gap-1">
                    <span>{locale === 'en' ? 'Open' : locale === 'ja' ? '開く' : '바로가기'}</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-(--border-subtle) py-6 text-xs text-(--text-muted)">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>AtomSystem — Single Source of Truth for Design Tokens &amp; UI</span>
          <div className="flex flex-wrap items-center gap-3 text-xs text-(--text-secondary)">
            <Link href="/guide" className="hover:text-(--text-primary)">Docs</Link>
            <Link href="/components/button" className="hover:text-(--text-primary)">Components</Link>
            <Link href="/blocks" className="hover:text-(--text-primary)">Blocks</Link>
            {isLocalHost && <Link href="/tokens" className="hover:text-(--text-primary)">Tokens</Link>}
            {isLocalHost && <Link href="/patterns" className="hover:text-(--text-primary)">Patterns</Link>}
            <Link href="/studio" className="hover:text-(--text-primary)">Studio</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
