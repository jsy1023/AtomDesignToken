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

type WorkflowTab = 'init' | 'studio' | 'assemble';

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
  const [activeBlock, setActiveBlock] = useState('realtime-chart');

  const copyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 2000);
  };

  const initSnippet = `$ npx atomsystem init --mcp

  ✓ Universal AI Guide   -> AGENTS.md
  ✓ Claude Code Rules    -> CLAUDE.md
  ✓ Cursor Rules         -> .cursorrules
  ✓ Agent Skill          -> .agents/skills/atomsystem/SKILL.md
  ✓ Unified Token SSOT   -> tokens/tokens.json
  ✓ Zero-Runtime CSS     -> css/atom-ui.css
  ✓ MCP Server Config    -> .mcp.json

${t('home.workflow.initComment')}`;

  const studioSnippet = `$ npx atomsystem studio
  ✓ Local Studio         -> http://localhost:4000
  ✓ Token SSOT           -> tokens/tokens.json
  ✓ Figma Sync           -> local only

${t('home.workflow.studioComment')}`;

  const assembleSnippet = `${t('home.workflow.assembleComment')}
$ npx atomsystem recipe
$ npx atomsystem recipe login --apply
$ npx atomsystem plan --check plan.json
$ npx atomsystem plan --code plan.json

${t('home.workflow.assemblePrompt')}`;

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
              <span className="text-(--text-primary)">npx atomsystem init --mcp</span>
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                type="button"
                onClick={() => copyCommand('npx atomsystem init --mcp')}
                className="text-(--text-muted) hover:text-(--text-primary) h-6 w-6 p-0"
                title={t('common.copy', '명령어 복사')}
              >
                {copiedCmd === 'npx atomsystem init --mcp' ? (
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
          <figure className="pt-4 m-0 min-w-0 max-w-full">
            <video
              className="block w-full max-w-full h-auto rounded-(--radius-lg) border border-(--border-subtle)"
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
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">1 · init --mcp</span><span aria-hidden="true">→</span>
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">2 · studio</span><span aria-hidden="true">→</span>
              <span className="border border-(--border-subtle) rounded-full px-3 py-1 font-semibold text-(--text-secondary)">3 · recipe / MCP</span>
              {t('home.usageCaption')}
            </figcaption>
          </figure>
        </section>

        {/* 2. Gateway workflow: init --mcp -> studio -> recipe/MCP */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">{t('home.workflowTitle')}</h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">{t('home.workflowDesc')}</p>
          </div>
          <TabsList className="flex-wrap">
            <TabsTrigger active={activeWorkflow === 'init'} onClick={() => setActiveWorkflow('init')}>{t('home.workflow.initTab')}</TabsTrigger>
            <TabsTrigger active={activeWorkflow === 'studio'} onClick={() => setActiveWorkflow('studio')}>{t('home.workflow.studioTab')}</TabsTrigger>
            <TabsTrigger active={activeWorkflow === 'assemble'} onClick={() => setActiveWorkflow('assemble')}>{t('home.workflow.assembleTab')}</TabsTrigger>
          </TabsList>
          {([
            { id: 'init' as WorkflowTab, head: t('home.workflow.initHead'), href: '/guide#getting-started', link: t('home.workflow.learnMore'), code: initSnippet },
            { id: 'studio' as WorkflowTab, head: t('home.workflow.studioHead'), href: '/studio', link: t('home.workflow.studioGuide'), code: studioSnippet },
            { id: 'assemble' as WorkflowTab, head: t('home.workflow.assembleHead'), href: '/guide#cli-reference', link: t('home.workflow.cliReference'), code: assembleSnippet },
          ]).map((tab) => (
            <TabsContent key={tab.id} active={activeWorkflow === tab.id} className="p-0 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
                <span className="font-mono text-(--text-secondary)">{tab.head}</span>
                <Link href={tab.href} className="text-(--accent-primary) font-semibold hover:underline flex items-center gap-1 shrink-0">
                  <span>{tab.link}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <CodeHighlight code={tab.code} language="bash" className="p-4 text-xs" />
            </TabsContent>
          ))}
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
                  {t('home.preview.brandColor')}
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
                  {t('home.preview.radius')}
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
                      {t('home.preview.inviteTitle')}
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
                    {t('home.preview.cancel')}
                  </Button>
                  <Button variant="primary" size="sm">
                    {t('home.preview.sendInvite')}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </section>


        {/* 3.5 Live Design Blocks — tab showcase with add-command copy */}
        <section className="space-y-4" data-testid="live-blocks">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">{t('home.blocks.title')}</h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">{t('home.blocks.desc')}</p>
          </div>
          {(() => {
            const liveBlocks = [
              { id: 'realtime-chart', title: 'Realtime Chart', node: <RealtimeChartBlock locale={blockLocale} /> },
              { id: 'metric-stats', title: 'Metric Stats', node: <MetricStatsBlock locale={blockLocale} /> },
              { id: 'interactive-chat', title: 'Interactive Chat', node: <InteractiveChatBlock locale={blockLocale} /> },
              { id: 'card-list', title: 'Card List', node: <CardListBlock locale={blockLocale} /> },
              { id: 'pricing-plan', title: 'Pricing Plan', node: <PricingPlanBlock locale={blockLocale} /> },
              { id: 'file-explorer', title: 'File Explorer', node: <FileExplorerBlock locale={blockLocale} /> },
              { id: 'slider-showcase', title: 'Slider Showcase', node: <SliderShowcaseBlock locale={blockLocale} /> },
            ];
            const active = liveBlocks.find((b) => b.id === activeBlock) || liveBlocks[0];
            const addCmd = `npx atomsystem add ${active.id}`;
            return (
              <>
                <TabsList className="flex-wrap">
                  {liveBlocks.map((block) => (
                    <TabsTrigger key={block.id} active={activeBlock === block.id} onClick={() => setActiveBlock(block.id)}>
                      {block.title}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <div data-block-preview={active.id} className="border border-(--border-subtle) bg-(--bg-primary) overflow-hidden" style={{ borderRadius: radius }}>
                  <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-(--text-primary)">{active.title}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-(--text-muted)">
                      {addCmd}
                      <Button variant="ghost" size="sm" isIconOnly type="button" onClick={() => copyCommand(addCmd)} className="text-(--text-muted) hover:text-(--text-primary) h-6 w-6 p-0" title={t('home.blocks.copyAdd')} aria-label={t('home.blocks.copyAdd')}>
                        {copiedCmd === addCmd ? <Check className="w-3.5 h-3.5 text-(--atom-color-success)" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                    </span>
                  </div>
                  <div className="p-4">{active.node}</div>
                </div>
              </>
            );
          })()}
        </section>

        {/* Core tokens — visible and click-to-copy, flat */}
        <section className="space-y-4" data-testid="core-tokens">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-(--text-primary)">
              {t('home.coreTokens.title')}
            </h2>
            <p className="text-xs sm:text-sm text-(--text-secondary)">
              {t('home.coreTokens.desc')}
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
                <code className="text-[11px] font-mono text-(--text-muted) break-all">{copiedToken === token.varName ? t('home.coreTokens.copied') : token.varName}</code>
              </Button>
            ))}
          </div>
        </section>

        {/* 4. Explore Directory */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-(--text-primary)">
            {t('home.exploreTitle')}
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
                    <span>{t('home.openLink')}</span>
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
