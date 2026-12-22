'use client';

import React from 'react';
import { ExternalLink, FileCode } from 'lucide-react';
import { Button, NativeSelect } from '@/components/ui';
import { getTokensCopy, SupportedLocale } from './tokensCopy';

interface TokensHeroSectionProps {
  locale: SupportedLocale;
  title: string;
  description: string;
  brandColorLabel: string;
  radiusLabel: string;
  jsonTabLabel: string;
  liveBrandColor: string;
  liveRadius: string;
  isJsonActive: boolean;
  onUpdateColor: (color: string) => void;
  onUpdateRadius: (radius: string) => void;
  onSelectJsonTab: () => void;
}

const BRAND_COLOR_SWATCHES = ['var(--accent-primary)', '#ff6f0f', '#047857', '#7c3aed'] as const; // atom-ignore: brand swatch seed colors the visitor applies, not page styling

export function TokensHeroSection({
  locale,
  title,
  description,
  brandColorLabel,
  radiusLabel,
  jsonTabLabel,
  liveBrandColor,
  liveRadius,
  isJsonActive,
  onUpdateColor,
  onUpdateRadius,
  onSelectJsonTab,
}: TokensHeroSectionProps) {
  const copy = (key: Parameters<typeof getTokensCopy>[1]) => getTokensCopy(locale, key);

  return (
    <section className="flex flex-col gap-3 border-b border-(--border-subtle) pb-4 sm:pb-5">
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-(--text-muted)">
        <a
          href="https://www.designtokens.org/tr/2025.10/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-(--text-primary) transition-colors underline underline-offset-2"
        >
          <span>W3C DTCG 2025.10 Spec</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
          <span className="sr-only">{copy('opensInNewTab')}</span>
        </a>
        <span>•</span>
        <span>Single Source of Truth (SSOT)</span>
        <span>•</span>
        <span>3-Tier Architecture</span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-2">
          <h1 className="docs-h1">{title}</h1>
          <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
            {description}
          </p>
        </div>

        {/* Quick Live Preview Controls - Clean Minimal Strip */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono pb-1">
          <div className="flex items-center gap-2">
            <span className="text-(--text-muted)">{brandColorLabel}</span>
            <div className="flex items-center gap-1.5">
              {BRAND_COLOR_SWATCHES.map((c) => (
                <Button
                  key={c}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  onClick={() => onUpdateColor(c)}
                  className={`w-4 h-4 min-w-4 p-0 rounded-full border transition-transform ${
                    liveBrandColor === c ? 'scale-125 border-(--text-primary)' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
          </div>

          <span className="text-(--border-subtle)">|</span>

          <div className="flex items-center gap-2">
            <span className="text-(--text-muted)">{radiusLabel}</span>
            <NativeSelect
              value={liveRadius}
              onChange={(e) => onUpdateRadius(e.target.value)}
              className="w-auto text-xs px-2 py-0.5 font-mono"
            >
              <option value="6px">6px</option>
              <option value="12px">12px</option>
              <option value="16px">16px</option>
              <option value="9999px">9999px</option>
            </NativeSelect>
          </div>

          <span className="text-(--border-subtle)">|</span>

          <Button
            variant={isJsonActive ? 'primary' : 'outline'}
            size="sm"
            onClick={onSelectJsonTab}
            className="inline-flex items-center gap-1.5 text-xs font-semibold h-auto py-1 px-2.5"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{jsonTabLabel}</span>
          </Button>
        </div>
      </div>

      {/* 3-Tier Architecture Specification - Flat List */}
      <div className="pt-4 border-t border-(--border-subtle)">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-1">
            <div className="text-xs font-mono text-(--text-muted) uppercase">Tier 1 · Global / Raw</div>
            <h2 className="font-semibold text-sm text-(--text-primary)">{copy('tier1Title')}</h2>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {copy('tier1DescPrefix')}
              <code className="font-mono text-xs">blue-600: var(--accent-primary)</code>,{' '}
              <code className="font-mono text-xs">radius-16: 16px</code>).
            </p>
          </div>

          <div className="space-y-1 md:border-l md:border-(--border-subtle) md:pl-6">
            <div className="text-xs font-mono text-(--accent-primary) uppercase">{copy('tier2Badge')}</div>
            <h2 className="font-semibold text-sm text-(--text-primary)">{copy('tier2Title')}</h2>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {copy('tier2DescPrefix')}
              <code className="font-mono text-xs">--atom-color-primary</code>
              {copy('tier2DescSuffix')}
            </p>
          </div>

          <div className="space-y-1 md:border-l md:border-(--border-subtle) md:pl-6">
            <div className="text-xs font-mono text-(--text-muted) uppercase">Tier 3 · Component</div>
            <h2 className="font-semibold text-sm text-(--text-primary)">{copy('tier3Title')}</h2>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {copy('tier3DescPrefix')}
              <code className="font-mono text-xs">.atom-btn-primary</code>).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
