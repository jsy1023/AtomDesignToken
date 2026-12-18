'use client';

/**
 * "The Living Spec Sheet" shared primitives for the homepage.
 * Flat by design: solid semantic surfaces, 1px hairlines, typography and
 * spacing only. The Token X-Ray overlay is a functional inspection aid
 * (dashed outline + mono token label), not decoration.
 */
import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface HomeStats {
  version: string;
  components: number;
  tokens: number;
  themes: number;
  blocks: number;
  recipes: number;
}

/** Full-bleed alternating band with side rails and corner crosshairs. */
export function SpecBand({
  tone = 'primary',
  children,
  className = '',
  testId,
}: {
  tone?: 'primary' | 'secondary';
  children: React.ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <section
      data-testid={testId}
      className={`w-full border-b border-(--border-subtle) ${
        tone === 'secondary' ? 'bg-(--bg-secondary)' : 'bg-(--bg-primary)'
      }`}
    >
      <div
        className={`relative mx-auto w-full max-w-6xl border-x border-(--border-subtle) px-4 py-14 sm:px-8 sm:py-20 ${className}`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute left-1 -top-2.5 select-none font-mono text-sm text-(--border-strong)">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-1 -top-2.5 select-none font-mono text-sm text-(--border-strong)">+</span>
        {children}
      </div>
    </section>
  );
}

export function SectionIndex({ index, title, desc }: { index: string; title: string; desc: string }) {
  return (
    <div className="mb-8 space-y-3 sm:mb-10">
      <p className="font-mono text-xs font-semibold tracking-widest text-(--accent-primary)">{index}</p>
      <h2 className="break-keep text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-(--text-primary) sm:text-4xl">{title}</h2>
      <p className="max-w-xl break-keep text-sm leading-relaxed text-(--text-secondary) sm:text-base">{desc}</p>
    </div>
  );
}

/**
 * Token X-Ray wrapper: when on, outlines the region with a 1px dashed
 * hairline and pins the real token/component label it is built from.
 */
export function XRay({
  on,
  label,
  children,
  className = '',
}: {
  on: boolean;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative ${className}`}
      style={on ? { outline: '1px dashed var(--accent-primary)', outlineOffset: '4px' } : undefined}
    >
      {on && (
        <span
          data-xray-label={label}
          className="pointer-events-none absolute left-0 top-0 z-10 -translate-y-1/2 border border-dashed border-(--accent-primary) bg-(--bg-primary) whitespace-nowrap px-1.5 py-0.5 font-mono text-xs leading-none text-(--accent-primary)"
        >
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

/** Single-line command bar with one-click copy. */
export function CopyBar({
  command,
  testId,
  className = '',
}: {
  command: string;
  testId?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div
      data-testid={testId}
      className={`flex min-w-0 items-center gap-2 border border-(--border-subtle) bg-(--bg-secondary) py-1.5 pl-3 pr-1.5 ${className}`}
    >
      <span aria-hidden="true" className="font-mono text-xs text-(--text-muted)">$</span>
      <code className="min-w-0 flex-1 truncate font-mono text-xs text-(--text-primary) xl:text-sm">{command}</code>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        isIconOnly
        onClick={copy}
        className="h-7 w-7 shrink-0 p-0 text-(--text-muted) hover:text-(--text-primary)"
        title={t('home.spec.copyCommand')}
        aria-label={`${t('home.spec.copyCommand')}: ${command}`}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-(--atom-color-success)" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
      <span role="status" className="sr-only">{copied ? t('home.spec.copied') : ''}</span>
    </div>
  );
}
