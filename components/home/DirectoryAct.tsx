'use client';

/** Act 5 — Precision directory index (4×2 hairline grid), closing CTA, footer. */
import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import { CopyBar, SectionIndex, SpecBand, XRay, type HomeStats } from './spec';

export function DirectoryAct({ stats, xray }: { stats: HomeStats; xray: boolean }) {
  const { t } = useI18n();
  const items = [
    { href: '/guide', title: t('home.directory.guideTitle'), desc: t('home.directory.guideDesc'), count: null as number | null },
    { href: '/components', title: t('home.directory.componentsTitle'), desc: t('home.directory.componentsDesc'), count: stats.components },
    { href: '/themes', title: t('home.spec.themesTitle'), desc: t('home.spec.themesDesc'), count: stats.themes },
    { href: '/recipes', title: t('home.spec.recipesTitle'), desc: t('home.spec.recipesDesc'), count: stats.recipes },
    { href: '/blocks', title: t('home.directory.blocksTitle'), desc: t('home.directory.blocksDesc'), count: stats.blocks },
    { href: '/tokens', title: t('home.directory.tokensTitle'), desc: t('home.directory.tokensDesc'), count: stats.tokens },
    { href: '/patterns', title: t('home.directory.patternsTitle'), desc: t('home.directory.patternsDesc'), count: null },
    { href: '/studio', title: t('home.directory.studioTitle'), desc: t('home.directory.studioDesc'), count: null },
  ];

  return (
    <>
      <SpecBand tone="primary" testId="directory-act">
        <SectionIndex index={t('home.spec.dirIndex')} title={t('home.spec.dirTitle')} desc={t('home.spec.dirDesc')} />
        <XRay on={xray} label="--atom-border-subtle · gap-px grid">
          <nav aria-label={t('home.spec.dirTitle')} className="grid grid-cols-1 gap-px border border-(--border-subtle) bg-(--border-subtle) sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col gap-2 bg-(--bg-primary) p-5 no-underline transition-colors hover:bg-(--bg-secondary)"
              >
                <span className="flex items-center justify-between font-mono text-xs text-(--text-muted)">
                  <span className="tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-(--text-muted) group-hover:text-(--text-primary)" aria-hidden="true" />
                </span>
                <span className="text-base font-bold text-(--text-primary)">
                  {item.title}
                  {item.count !== null && (
                    <span className="ml-2 font-mono text-sm font-semibold tabular-nums text-(--accent-primary)">{item.count}</span>
                  )}
                </span>
                <span className="text-xs leading-relaxed text-(--text-secondary)">{item.desc}</span>
              </Link>
            ))}
          </nav>
        </XRay>

        {/* Closing CTA band */}
        <div className="mt-10 flex flex-col gap-4 border border-(--border-strong) p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h3 className="text-xl font-bold tracking-[-0.025em] text-(--text-primary) sm:text-2xl">{t('home.spec.closingTitle')}</h3>
            <p className="text-sm text-(--text-secondary)">{t('home.spec.closingDesc')}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CopyBar command="npx atomsystem init --mcp" className="min-w-0 sm:w-80" />
            <Link
              href="/guide"
              className="inline-flex shrink-0 items-center gap-2 bg-(--accent-primary) px-5 py-2.5 text-sm font-semibold text-(--atom-text-on-primary) no-underline transition-opacity hover:opacity-90"
            >
              <span>{t('home.getStarted')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </SpecBand>

      <footer className="w-full bg-(--bg-primary) text-xs text-(--text-muted)">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 border-x border-(--border-subtle) px-4 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <span>
            {t('home.spec.footerTagline')} · <span className="font-mono tabular-nums">v{stats.version}</span>
          </span>
          <nav aria-label={t('home.spec.dirTitle')} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-(--text-secondary)">
            {items.map((item) => (
              <Link key={item.href} href={item.href} className="no-underline hover:text-(--text-primary)">
                {item.title}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </>
  );
}
