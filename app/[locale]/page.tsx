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
import {
  RealtimeChartBlock,
  InteractiveChatBlock,
  CardListBlock,
  SliderShowcaseBlock,
  PricingPlanBlock,
  MetricStatsBlock,
  FileExplorerBlock,
} from '@/components/blocks';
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
  const blockLocale = locale === 'en' || locale === 'ja' ? locale : 'ko';
  const { theme, colorMode, toggleColorMode, updateColor, updateBorderRadius } = useThemeEditor();
  const { t } = useI18n();
  
  const brandColor = theme?.color?.primary || 'var(--accent-primary)';
  const radius = theme?.borderRadius || '8px';

  const [copiedCmd, setCopiedCmd] = useState('');
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowTab>('init');
  const [previewEmail, setPreviewEmail] = useState('');
  const [copiedToken, setCopiedToken] = useState('');

  const copyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 2000);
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
    { title: t('home.directory.guideTitle'), desc: t('home.directory.guideDesc'), href: '/guide', icon: BookOpen },
    { title: t('home.directory.componentsTitle'), desc: t('home.directory.componentsDesc'), href: '/components', icon: Layers },
    { title: t('home.directory.blocksTitle'), desc: t('home.directory.blocksDesc'), href: '/blocks', icon: Box },
    { title: t('home.directory.tokensTitle'), desc: t('home.directory.tokensDesc'), href: '/tokens', icon: Palette },
    { title: t('home.directory.patternsTitle'), desc: t('home.directory.patternsDesc'), href: '/patterns', icon: Code2 },
    { title: t('home.directory.studioTitle'), desc: t('home.directory.studioDesc'), href: '/studio', icon: Sliders },
  ];

  const visibleDirectoryLinks = directoryLinks;

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col justify-between transition-colors">
      <Header brandColor={brandColor} />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 sm:py-20 flex-1 flex flex-col gap-16 sm:gap-24">
        {/* 1. Hero: Clear Value Prop + Direct Action */}
        <section className="space-y-6 max-w-4xl mx-auto w-full text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-(--text-muted)">
            <Badge variant="primary">{t('home.countsBadge')}</Badge>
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

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-(--text-primary) leading-tight">
            <span className="whitespace-pre-line">{t('home.heroTitle')}</span>
          </h1>

          <p className="text-base sm:text-lg text-(--text-secondary) leading-relaxed max-w-2xl mx-auto">
            {t('home.heroSubtitle')}
          </p>

          {/* Primary CTAs */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/guide"
              style={{ borderRadius: radius }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-(--accent-primary) text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition "
            >
              <span>
                {t('home.getStarted')}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/components"
              style={{ borderRadius: radius }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-(--bg-secondary) border border-(--border-strong) text-(--text-primary) text-xs sm:text-sm font-semibold hover:bg-(--bg-primary) transition"
            >
              <span>
                {t('home.browseComponents')}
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
                {copiedCmd === 'npx atomsystem init' ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-xs font-mono">
              <Sliders className="w-3.5 h-3.5 text-(--accent-primary)" />
              <span className="text-(--text-primary)">npx atomsystem studio</span>
              <span className="text-(--text-muted)">localhost:4000</span>
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                type="button"
                onClick={() => copyCommand('npx atomsystem studio')}
                className="text-(--text-muted) hover:text-(--text-primary) h-6 w-6 p-0"
                title={t('home.studioCommandLabel')}
                aria-label={t('home.studioCommandLabel')}
              >
                {copiedCmd === 'npx atomsystem studio' ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
          <figure className="pt-4">
            <video
              className="w-full rounded-(--radius-lg) border border-(--border-subtle)"
              autoPlay
              muted
              loop
              playsInline
              poster="/video/usage-poster.png"
              aria-label={t('home.usageVideoLabel')}
            >
              <source src="/video/usage.webm" type="video/webm" />
              <source src="/video/usage.mp4" type="video/mp4" />
            </video>
            <figcaption className="pt-3 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-(--text-muted)">
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">1 · init</span><span aria-hidden="true">→</span>
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">2 · add</span><span aria-hidden="true">→</span>
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">3 · check</span>
              {t('home.usageCaption')}
            </figcaption>
          </figure>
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
              <Link href="/components" className="text-(--accent-primary) font-semibold hover:underline flex items-center gap-1">
                <span>{t('home.viewComponents')}</span>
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
                <span>{t('home.studioPreviewTitle')}</span>
              </h2>
              <p className="text-xs text-(--text-secondary)">
                {t('home.studioPreviewDesc').split('{command}').map((part, i, arr) => (
                  <React.Fragment key={i}>
                    {part}
                    {i < arr.length - 1 && (
                      <code className="font-mono text-(--text-primary)">npx atomsystem studio</code>
                    )}
                  </React.Fragment>
                ))}
              </p>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-(--radius-sm) bg-(--bg-primary) border border-(--border-strong) text-xs font-semibold text-(--text-primary) hover:bg-(--bg-secondary) transition shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-(--accent-primary)" />
              <span>{t('home.studioGuideLink')}</span>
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


        {/* 3.5 Live Design Blocks — actual block components, not cards */}
        <section className="space-y-4" data-testid="live-blocks">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">
              {locale === 'en' ? 'Live Design Blocks' : locale === 'ja' ? 'ライブデザインブロック' : '라이브 디자인 블록'}
            </h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">
              {locale === 'en'
                ? 'The actual blocks below are rendered live — interact with them, then copy via CLI.'
                : locale === 'ja'
                ? '下のブロックは実際にレンダリングされています。触ってからCLIでコピーできます。'
                : '아래 블록은 카드가 아니라 실제 컴포넌트가 그대로 렌더링된 거예요. 직접 눌러보고 CLI로 복사하세요.'}
            </p>
          </div>
          {[
            { id: 'realtime-chart', title: 'Realtime Chart', node: <RealtimeChartBlock locale={blockLocale} /> },
            { id: 'metric-stats', title: 'Metric Stats', node: <MetricStatsBlock locale={blockLocale} /> },
            { id: 'interactive-chat', title: 'Interactive Chat', node: <InteractiveChatBlock locale={blockLocale} /> },
            { id: 'card-list', title: 'Card List', node: <CardListBlock locale={blockLocale} /> },
            { id: 'pricing-plan', title: 'Pricing Plan', node: <PricingPlanBlock locale={blockLocale} /> },
            { id: 'file-explorer', title: 'File Explorer', node: <FileExplorerBlock locale={blockLocale} /> },
            { id: 'slider-showcase', title: 'Slider Showcase', node: <SliderShowcaseBlock locale={blockLocale} /> },
          ].map((block) => (
            <div key={block.id} data-block-preview={block.id} className="border border-(--border-subtle) bg-(--bg-primary) overflow-hidden" style={{ borderRadius: radius }}>
              <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-(--text-primary)">{block.title}</span>
                <span className="font-mono text-(--text-muted)">npx atomsystem add {block.id}</span>
              </div>
              <div className="p-4">{block.node}</div>
            </div>
          ))}
        </section>


        {/* Core tokens — visible and click-to-copy, flat */}
        <section className="space-y-4" data-testid="core-tokens">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">
              {locale === 'en' ? 'Core tokens' : locale === 'ja' ? 'コアトークン' : '핵심 토큰'}
            </h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">
              {locale === 'en' ? 'Click a token to copy its CSS variable.' : locale === 'ja' ? 'トークンをクリックするとCSS変数をコピーします。' : '토큰을 누르면 CSS 변수가 복사돼요.'}
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { name: 'Primary', varName: '--atom-color-primary', swatch: 'var(--atom-color-primary)' },
              { name: 'Primary subtle', varName: '--atom-color-primary-subtle', swatch: 'var(--atom-color-primary-subtle)' },
              { name: 'Success', varName: '--atom-color-success', swatch: 'var(--atom-color-success)' },
              { name: 'Warning', varName: '--atom-color-warning', swatch: 'var(--atom-color-warning)' },
              { name: 'Danger', varName: '--atom-color-danger', swatch: 'var(--atom-color-danger)' },
              { name: 'Text primary', varName: '--atom-text-primary', swatch: 'var(--atom-text-primary)' },
              { name: 'Text secondary', varName: '--atom-text-secondary', swatch: 'var(--atom-text-secondary)' },
              { name: 'Border subtle', varName: '--atom-border-subtle', swatch: 'var(--atom-border-subtle)' },
            ].map((token) => (
              <Button
                key={token.varName}
                type="button"
                variant="outline"
                className="h-auto flex-col items-stretch text-left p-4 gap-2"
                onClick={() => { navigator.clipboard.writeText(`var(${token.varName})`); setCopiedToken(token.varName); setTimeout(() => setCopiedToken(''), 2000); }}
              >
                <span className="block h-10 rounded-(--radius-sm) border border-(--border-subtle)" style={{ backgroundColor: token.swatch }} />
                <span className="text-sm font-semibold text-(--text-primary)">{token.name}</span>
                <code className="text-[11px] font-mono text-(--text-muted) break-all">{copiedToken === token.varName ? (locale === 'ko' ? '✓ 복사됨' : locale === 'ja' ? '✓ コピー済み' : '✓ Copied') : token.varName}</code>
              </Button>
            ))}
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
                    <ArrowRight className="w-3 h-3" />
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
            <Link href="/components" className="hover:text-(--text-primary)">Components</Link>
            <Link href="/blocks" className="hover:text-(--text-primary)">Blocks</Link>
            {<Link href="/tokens" className="hover:text-(--text-primary)">Tokens</Link>}
            {<Link href="/patterns" className="hover:text-(--text-primary)">Patterns</Link>}
            <Link href="/studio" className="hover:text-(--text-primary)">Studio</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
