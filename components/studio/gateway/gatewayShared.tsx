'use client';

import React from 'react';
import { Badge } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import type { StudioGatewayStatus } from '@/src/studioGateway';

export type GatewayStatus = StudioGatewayStatus;

export const gatewaySectionClass =
  'border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary) p-4 flex flex-col gap-3';
export const gatewayTitleClass = 'text-sm font-bold text-(--text-primary)';
export const gatewayMetaClass = 'text-xs font-mono text-(--text-secondary) break-all';

/** Numbered step header shared by the four Gateway Hub connection cards. */
export function GatewayStepHeader({
  step,
  title,
  badge,
}: {
  step: number;
  title: string;
  badge: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className={`${gatewayTitleClass} flex items-center gap-2`}>
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-(--border-strong) text-xs font-bold text-(--text-primary)"
        >
          {step}
        </span>
        {title}
      </h3>
      {badge}
    </div>
  );
}

/** The 4-step connection pipeline strip above the cards. */
export function GatewayStepper({ gateway }: { gateway: GatewayStatus }) {
  const { t } = useStudio();
  const steps = [
    { label: t('gatewayStepStudio'), ok: true },
    { label: t('gatewayStepSsot'), ok: gateway.ssot.driftOk },
    { label: t('gatewayStepFigma'), ok: gateway.figma.driftOk && !!gateway.figma.lastFigmaPingAt },
    { label: t('gatewayStepMcp'), ok: gateway.mcp.hasAtomsystemServer },
  ];
  return (
    <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label={t('gatewayTitle')}>
      {steps.map((step, index) => (
        <li
          key={step.label}
          className="flex items-center gap-2 border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary) px-3 py-2"
        >
          <span
            aria-hidden="true"
            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
              step.ok
                ? 'border-(--atom-color-success) text-(--atom-color-success)'
                : 'border-(--border-strong) text-(--text-secondary)'
            }`}
          >
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-(--text-primary)">
            {step.label}
          </span>
          <Badge variant={step.ok ? 'success' : 'warning'}>
            {step.ok ? '✓' : '!'}
          </Badge>
        </li>
      ))}
    </ol>
  );
}
