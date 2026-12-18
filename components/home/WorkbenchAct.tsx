'use client';

/**
 * Act 3 — Brand workbench: representative theme chips re-skin the whole
 * page instantly (semantic tokens only), a live block stage, and a
 * click-to-copy token strip for the active theme.
 */
import React, { useState } from 'react';
import { ArrowRight, Check, Moon, Sun } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Button, TabsList, TabsTrigger } from '@/components/ui';
import {
  CardListBlock,
  FileExplorerBlock,
  InteractiveChatBlock,
  MetricStatsBlock,
  PricingPlanBlock,
  RealtimeChartBlock,
  SliderShowcaseBlock,
} from '@/components/blocks';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useI18n } from '@/lib/i18n';
import { INITIAL_STUDIO_THEMES, studioThemeToThemeConfig } from '@/lib/data/themeData';
import { CopyBar, SectionIndex, SpecBand, XRay, type HomeStats } from './spec';

// Representative presets that actually exist in the registry
// (the directive's Toss chip has no registered theme id, so the
// monochrome preset takes the sixth slot instead of a dead command).
const THEME_CHIPS: { id: string; label: string }[] = [
  { id: 'ocean-blue', label: 'Default' },
  { id: 'linear.app', label: 'Linear' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'vercel', label: 'Vercel' },
  { id: 'notion', label: 'Notion' },
  { id: 'minimal-mono', label: 'Mono' },
];
const RADIUS_OPTIONS = ['4px', '8px', '12px', '9999px'];
const TOKEN_STRIP = [
  '--atom-color-primary',
  '--atom-color-primary-subtle',
  '--atom-color-success',
  '--atom-color-warning',
  '--atom-color-danger',
  '--atom-bg-primary',
  '--atom-text-primary',
  '--atom-border-subtle',
];

export function WorkbenchAct({ stats, xray }: { stats: HomeStats; xray: boolean }) {
  const { t } = useI18n();
  const locale = useLocale();
  const blockLocale = locale === 'en' || locale === 'ja' ? locale : 'ko';
  const { theme, colorMode, toggleColorMode, updateBorderRadius, applyFullTheme } = useThemeEditor();
  const [activeThemeId, setActiveThemeId] = useState('ocean-blue');
  const [activeBlock, setActiveBlock] = useState('metric-stats');
  const [copiedToken, setCopiedToken] = useState('');
  const radius = theme?.borderRadius || '8px';

  const liveBlocks = [
    { id: 'metric-stats', title: 'Metric Stats', node: <MetricStatsBlock locale={blockLocale} /> },
    { id: 'realtime-chart', title: 'Realtime Chart', node: <RealtimeChartBlock locale={blockLocale} /> },
    { id: 'interactive-chat', title: 'Interactive Chat', node: <InteractiveChatBlock locale={blockLocale} /> },
    { id: 'pricing-table', title: 'Pricing Plan', node: <PricingPlanBlock locale={blockLocale} /> },
    { id: 'file-explorer', title: 'File Explorer', node: <FileExplorerBlock locale={blockLocale} /> },
    { id: 'card-list', title: 'Card List', node: <CardListBlock locale={blockLocale} /> },
    { id: 'interactive-slider', title: 'Slider Showcase', node: <SliderShowcaseBlock locale={blockLocale} /> },
  ];
  const active = liveBlocks.find((block) => block.id === activeBlock) || liveBlocks[0];
  const addCmd = `npx atomsystem add ${active.id}`;

  const applyTheme = (id: string) => {
    const preset = INITIAL_STUDIO_THEMES.find((item) => item.id === id);
    if (!preset) return;
    applyFullTheme(studioThemeToThemeConfig(preset));
    setActiveThemeId(id);
  };

  return (
    <SpecBand tone="primary" testId="workbench-act">
      <SectionIndex index={t('home.spec.workIndex')} title={t('home.spec.workTitle')} desc={t('home.spec.workDesc')} />

      <div data-testid="live-blocks" className="border border-(--border-subtle)">
        {/* Docking bar: themes + radius + mode + all-themes link */}
        <div className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) bg-(--bg-secondary) px-3 py-2.5">
          {THEME_CHIPS.map((chip) => {
            const preset = INITIAL_STUDIO_THEMES.find((item) => item.id === chip.id);
            return (
              <Button
                key={chip.id}
                type="button"
                size="sm"
                variant={activeThemeId === chip.id ? 'primary' : 'outline'}
                aria-pressed={activeThemeId === chip.id}
                data-theme-chip={chip.id}
                onClick={() => applyTheme(chip.id)}
                className="h-auto gap-1.5 px-2.5 py-1 text-xs"
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-full border border-(--border-strong)"
                  style={{ backgroundColor: preset?.brandColor }}
                />
                <span>{chip.id === 'ocean-blue' ? t('home.spec.defaultTheme') : chip.label}</span>
              </Button>
            );
          })}
          <span className="mx-1 hidden h-5 w-px bg-(--border-subtle) sm:block" aria-hidden="true" />
          <span className="font-mono text-xs text-(--text-muted)">{t('home.spec.radius')}</span>
          {RADIUS_OPTIONS.map((option) => (
            <Button
              key={option}
              type="button"
              size="sm"
              variant={radius === option ? 'primary' : 'outline'}
              aria-pressed={radius === option}
              onClick={() => updateBorderRadius(option)}
              className="h-auto px-2 py-1 font-mono text-xs"
            >
              {option === '9999px' ? 'Pill' : option}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggleColorMode}
            aria-label={t('home.spec.mode')}
            className="h-auto gap-1.5 px-2.5 py-1 text-xs"
          >
            {colorMode === 'dark' ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{colorMode === 'dark' ? 'Light' : 'Dark'}</span>
          </Button>
          <Link
            href="/themes"
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-(--accent-primary) no-underline hover:underline"
          >
            <span>{stats.themes} · {t('home.spec.allThemes')}</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {/* Live block stage (real blocks, not cards about blocks) */}
        <div className="border-b border-(--border-subtle) px-3 pt-3">
          <TabsList className="flex-wrap">
            {liveBlocks.map((block) => (
              <TabsTrigger key={block.id} active={activeBlock === block.id} onClick={() => setActiveBlock(block.id)}>
                {block.title}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div data-block-preview={active.id} className="bg-(--bg-primary)">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border-subtle) px-4 py-2">
            <span className="font-mono text-xs font-semibold text-(--text-primary)">{active.title}</span>
            <CopyBar command={addCmd} className="border-0 bg-transparent py-0 pl-0 pr-0" />
          </div>
          <XRay on={xray} label={`<${active.title.replace(/ /g, '')}Block> · --atom-bg-primary`} className="m-4">
            <div className="min-w-0 overflow-x-auto">{active.node}</div>
          </XRay>
        </div>

        {/* Token strip for the active theme */}
        <div data-testid="core-tokens" className="grid grid-cols-2 border-t border-(--border-subtle) sm:grid-cols-4 lg:grid-cols-8">
          {TOKEN_STRIP.map((varName) => (
            <Button
              key={varName}
              type="button"
              variant="ghost"
              onClick={() => {
                navigator.clipboard.writeText(`var(${varName})`);
                setCopiedToken(varName);
                setTimeout(() => setCopiedToken(''), 2000);
              }}
              className="h-auto flex-col items-stretch gap-1.5 rounded-none border-r border-(--border-subtle) p-3 text-left last:border-r-0"
              title={`var(${varName})`}
            >
              <span aria-hidden="true" className="block h-6 border border-(--border-subtle)" style={{ backgroundColor: `var(${varName})` }} />
              <code className="font-mono text-xs leading-tight [overflow-wrap:break-word] text-(--text-muted)">
                {copiedToken === varName ? t('home.spec.tokenCopied') : varName}
              </code>
              {copiedToken === varName && <Check className="h-3 w-3 text-(--atom-color-success)" aria-hidden="true" />}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-(--border-subtle) bg-(--bg-secondary) px-3 py-2.5">
          <span className="font-mono text-xs text-(--text-muted)">{activeThemeId}</span>
          <CopyBar command={`npx atomsystem theme --set=${activeThemeId}`} className="min-w-0 flex-1 sm:max-w-md" />
        </div>
      </div>
    </SpecBand>
  );
}
