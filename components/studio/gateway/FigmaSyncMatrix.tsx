'use client';

import React, { useMemo, useState } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import {
  GatewayStepHeader,
  gatewayMetaClass,
  gatewaySectionClass,
  type GatewayStatus,
} from './gatewayShared';

type MatrixFilter = 'all' | 'local' | 'installed' | 'not-installed' | 'drift';

/**
 * Step 3: Figma plugin sync console — honest last-contact time, a
 * collapsible install/run guide, the full sync-target matrix with
 * search/filters, and the DTCG file download for plugin-free import.
 * Figma-side state lives in the Figma file; this shows the local half
 * (registered sets, installed files, manifest drift) and says so.
 */
export function FigmaSyncMatrix({
  gateway,
  busy,
  onDownloadDtcg,
}: {
  gateway: GatewayStatus;
  busy: boolean;
  onDownloadDtcg: () => void;
}) {
  const { t } = useStudio();
  const [guideOpen, setGuideOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MatrixFilter>('all');
  const { figma } = gateway;

  const pingLabel = useMemo(() => {
    if (!figma.lastFigmaPingAt) return t('gatewayFigmaPingNever');
    const minutes = Math.floor((Date.now() - Date.parse(figma.lastFigmaPingAt)) / 60000);
    return minutes < 1
      ? t('gatewayFigmaPingJustNow')
      : t('gatewayFigmaPingAgo', { minutes });
  }, [figma.lastFigmaPingAt, t]);

  const rows = figma.componentSets.filter((set) => {
    if (filter === 'local' && set.origin !== 'local') return false;
    if (filter === 'installed' && !set.installed) return false;
    if (filter === 'not-installed' && set.installed) return false;
    if (filter === 'drift' && !set.drift) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      set.id.toLowerCase().includes(q) ||
      set.name.toLowerCase().includes(q) ||
      set.componentSetName.toLowerCase().includes(q) ||
      set.category.toLowerCase().includes(q)
    );
  });

  const filters: { id: MatrixFilter; label: string }[] = [
    { id: 'all', label: t('gatewayFilterAll') },
    { id: 'local', label: t('gatewayFilterLocal') },
    { id: 'installed', label: t('gatewayFilterInstalled') },
    { id: 'not-installed', label: t('gatewayFilterNotInstalled') },
    { id: 'drift', label: t('gatewayFilterDrift') },
  ];

  return (
    <section className={gatewaySectionClass} aria-label={t('gatewayStepFigma')}>
      <GatewayStepHeader
        step={3}
        title={t('gatewayStepFigma')}
        badge={
          <Badge variant={figma.driftOk ? 'success' : 'warning'}>
            {figma.driftOk ? t('gatewayDriftOk') : t('gatewayDriftBad')}
          </Badge>
        }
      />
      <p className="text-xs text-(--text-secondary)">{pingLabel}</p>
      <p className="text-xs text-(--text-secondary)">{t('gatewayFigmaNote')}</p>

      <div>
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={guideOpen}
          onClick={() => setGuideOpen((open) => !open)}
          className="px-0 text-xs font-semibold text-(--text-primary)"
        >
          {guideOpen ? '▾' : '▸'} {t('gatewayPluginGuide')}
        </Button>
        {guideOpen && (
          <ol className="mt-1 flex flex-col gap-1 text-xs text-(--text-secondary)">
            <li>{t('gatewayGuide1')}</li>
            <li>{t('gatewayGuide2')}</li>
            <li>{t('gatewayGuide3')}</li>
          </ol>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('gatewayMatrixSearch')}
          aria-label={t('gatewayMatrixSearch')}
          className="w-56 text-xs"
        />
        <div className="flex flex-wrap gap-1" role="group" aria-label={t('gatewayStepFigma')}>
          {filters.map((entry) => {
            const isActive = filter === entry.id;
            return (
              <Button
                key={entry.id}
                variant={isActive ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={isActive}
                onClick={() => setFilter(entry.id)}
                className={`text-xs px-2 py-0.5 h-6 rounded-full border ${
                  isActive
                    ? 'bg-(--text-primary) text-(--bg-primary) border-(--text-primary) font-semibold'
                    : 'border-(--border-subtle) text-(--text-secondary) hover:text-(--text-primary)'
                }`}
              >
                {entry.label}
              </Button>
            );
          })}
        </div>
        <span className={gatewayMetaClass}>
          {t('gatewayMatrixCount', { shown: rows.length, total: figma.componentSetCount })}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-(--text-secondary)">{t('gatewayMatrixEmpty')}</p>
      ) : (
        <ul className="flex max-h-96 flex-col overflow-y-auto studio-scrollbar">
          {rows.map((set) => (
            <li
              key={set.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--border-subtle) py-1.5 last:border-b-0"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-(--text-primary)">
                  AtomSystem / {set.componentSetName}
                </span>
                <span className={gatewayMetaClass}>
                  {set.id} · {set.category}
                </span>
              </span>
              {set.origin === 'local' && <Badge variant="primary">Local</Badge>}
              <Badge variant={set.installed ? 'success' : 'neutral'}>
                {set.installed ? t('gatewayInstalled') : t('gatewayNotInstalled')}
              </Badge>
              <Badge variant={set.drift ? 'warning' : 'success'}>
                {set.drift ? t('gatewayDriftBad') : t('gatewayDriftOk')}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <div>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onDownloadDtcg}>
          {t('gatewayDownloadDtcg')}
        </Button>
      </div>
    </section>
  );
}
