'use client';

import React from 'react';
import Link from 'next/link';
import { Terminal, ArrowRight } from 'lucide-react';
import { Button, Input, Badge } from '@/components/ui';
import { getTokensCopy, SupportedLocale } from './tokensCopy';
import { onPrimaryColor } from '@/lib/services/onPrimary';

interface TokensLiveShowcaseSectionProps {
  locale: SupportedLocale;
  liveBrandColor: string;
  liveRadius: string;
}

export function TokensLiveShowcaseSection({
  locale,
  liveBrandColor,
  liveRadius,
}: TokensLiveShowcaseSectionProps) {
  const copy = (key: Parameters<typeof getTokensCopy>[1]) => getTokensCopy(locale, key);

  return (
    <>
      {/* 3. Live Token Interactive Showcase - Clean Flat Layout */}
      <section className="space-y-4 pt-6 border-t border-(--border-subtle)">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-mono text-(--text-muted)">Live Token Binding Showcase</div>
            <h3 className="text-lg font-bold text-(--text-primary)">{copy('showcaseHeading')}</h3>
          </div>
          <span className="text-xs text-(--text-muted) font-mono">{copy('frameworkCompat')}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* Interactive Component 1: Button */}
          <div className="space-y-2">
            <div className="text-xs text-(--text-muted) font-medium">{copy('showcaseBtnLabel')}</div>
            <div className="py-2 flex items-center">
              <Button
                style={{
                  backgroundColor: liveBrandColor,
                  borderRadius: liveRadius,
                  color: onPrimaryColor(liveBrandColor),
                }}
                className="font-semibold text-xs"
              >
                {copy('showcaseBtnText')}
              </Button>
            </div>
            <div className="text-[11px] font-mono text-(--text-muted)">
              background: {liveBrandColor}; border-radius: {liveRadius};
            </div>
          </div>

          {/* Interactive Component 2: Card */}
          <div className="space-y-2">
            <div className="text-xs text-(--text-muted) font-medium">{copy('showcaseMetricLabel')}</div>
            <div className="py-1 space-y-0.5">
              <div className="text-xs text-(--text-muted)">{copy('showcaseBalanceLabel')}</div>
              <div className="text-base font-bold" style={{ color: liveBrandColor }}>
                {copy('showcaseBalanceValue')}
              </div>
            </div>
            <div className="text-[11px] font-mono text-(--text-muted)">
              color: var(--atom-color-primary);
            </div>
          </div>

          {/* Interactive Component 3: Badge & Input */}
          <div className="space-y-2">
            <div className="text-xs text-(--text-muted) font-medium">{copy('showcaseInputBadgeLabel')}</div>
            <div className="py-1 space-y-1.5 max-w-xs">
              <Badge
                variant="primary"
                style={{ backgroundColor: liveBrandColor, color: onPrimaryColor(liveBrandColor) }}
              >
                Vivid Pill
              </Badge>
              <Input
                type="text"
                readOnly
                value={copy('showcaseInputValue')}
                className="w-full text-xs"
                style={{ borderColor: liveBrandColor, borderRadius: liveRadius }}
              />
            </div>
            <div className="text-[11px] font-mono text-(--text-muted)">
              border-color: {liveBrandColor}; border-radius: {liveRadius};
            </div>
          </div>
        </div>
      </section>

      {/* 4. AI Prompt & Usage Guide - Flat Banner */}
      <section className="pt-6 border-t border-(--border-subtle) flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-1.5 text-xs font-mono text-(--text-muted)">
            <Terminal className="w-3.5 h-3.5" />
            <span>{copy('aiPromptBadge')}</span>
          </div>
          <h3 className="text-base font-bold text-(--text-primary)">
            {copy('aiPromptTitle')}
          </h3>
          <p className="text-xs text-(--text-secondary) leading-relaxed">
            {copy('aiPromptDescPrefix')}{copy('aiPromptDescSuffix')}
          </p>
        </div>

        <Link
          href="/patterns"
          style={{ backgroundColor: liveBrandColor, borderRadius: liveRadius }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-white font-semibold text-xs hover:opacity-90 active:scale-95 transition-opacity shrink-0"
        >
          <span>{copy('viewUxPatterns')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </>
  );
}
