'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { StudioStatusBanner } from '@/components/studio/layout/StudioShell';
import { useStudio } from '@/components/studio/context/StudioContext';
import type { StudioGatewayStatus } from '@/src/studioGateway';

/**
 * Gateway Hub: the local studio's four connection directions in one view —
 * SSOT files on disk, Figma component sets registered in the manifest,
 * the MCP config AI agents connect with, and one-click theme apply.
 * Data comes from the local-only `/api/studio/gateway` endpoint; on the
 * public web there is no such API and the panel says so instead of
 * pretending to be connected.
 */
export function GatewayHubWorkspace() {
  const { t } = useStudio();
  const [gateway, setGateway] = useState<StudioGatewayStatus | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [themeQuery, setThemeQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/studio/gateway');
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'gateway unavailable');
      setGateway(data.gateway as StudioGatewayStatus);
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copyMcpConfig = async () => {
    if (!gateway) return;
    await navigator.clipboard.writeText(gateway.mcp.configText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyTheme = async (themeId: string) => {
    setApplyingId(themeId);
    try {
      const res = await fetch('/api/studio/gateway/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeId }),
      });
      const data = await res.json();
      if (data.success) setGateway(data.status as StudioGatewayStatus);
    } finally {
      setApplyingId(null);
    }
  };

  const sectionClass =
    'border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary) p-4 flex flex-col gap-3';
  const titleClass = 'text-sm font-bold text-(--text-primary)';
  const metaClass = 'text-xs font-mono text-(--text-secondary) break-all';

  const themes = gateway
    ? gateway.themes.presets.filter(
        (preset) =>
          !themeQuery ||
          preset.id.toLowerCase().includes(themeQuery.toLowerCase()) ||
          preset.name.toLowerCase().includes(themeQuery.toLowerCase())
      )
    : [];

  return (
    <main className="flex-1 h-full overflow-y-auto p-5 sm:p-7 studio-scrollbar flex flex-col gap-6">
      <StudioStatusBanner />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-(--text-primary)">{t('gatewayTitle')}</h2>
          <p className="text-xs text-(--text-secondary) mt-1">{t('gatewayDesc')}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          {t('gatewayRefresh')}
        </Button>
      </div>

      {unavailable && (
        <p className="text-xs text-(--atom-color-destructive) border border-(--border-subtle) rounded-(--radius-sm) p-4">
          {t('gatewayUnavailable')}
        </p>
      )}

      {gateway && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className={sectionClass} aria-label={t('gatewaySsot')}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={titleClass}>{t('gatewaySsot')}</h3>
                <Badge variant={gateway.ssot.driftOk ? 'success' : 'warning'}>
                  {gateway.ssot.driftOk ? t('gatewayDriftOk') : t('gatewayDriftBad')}
                </Badge>
              </div>
              <p className={metaClass}>
                {gateway.ssot.tokensExists ? '✓' : '✗'} {gateway.ssot.tokensPath}
                <br />
                {gateway.ssot.cssExists ? '✓' : '✗'} {gateway.ssot.cssPath}
                <br />
                {gateway.ssot.manifestExists ? '✓' : '✗'} {gateway.ssot.manifestPath} ·{' '}
                {gateway.ssot.contentHash.slice(0, 12)}
              </p>
              <p className={metaClass}>
                components {gateway.ssot.installedComponentCount}/{gateway.ssot.componentCount} ·
                tokens {gateway.ssot.tokenCount} · templates {gateway.ssot.templateCount}
              </p>
              {gateway.ssot.changedPaths.length > 0 && (
                <p className={metaClass}>{gateway.ssot.changedPaths.join(', ')}</p>
              )}
              <p className={metaClass}>
                {gateway.ssot.instructions
                  .map((entry) => `${entry.inSync ? '✓' : entry.present ? '↻' : '—'} ${entry.file}`)
                  .join(' · ')}
              </p>
            </section>

            <section className={sectionClass} aria-label={t('gatewayFigma')}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={titleClass}>{t('gatewayFigma')}</h3>
                <Badge variant={gateway.figma.driftOk ? 'success' : 'warning'}>
                  {gateway.figma.driftOk ? t('gatewayDriftOk') : t('gatewayDriftBad')}
                </Badge>
              </div>
              <p className={metaClass}>component sets {gateway.figma.componentSetCount}</p>
              <p className="text-xs text-(--text-secondary)">{t('gatewayFigmaNote')}</p>
              <p className={metaClass}>
                {gateway.figma.componentSets
                  .slice(0, 8)
                  .map((set) => set.componentSetName)
                  .join(' · ')}
                {gateway.figma.componentSetCount > 8
                  ? ` · +${gateway.figma.componentSetCount - 8}`
                  : ''}
              </p>
            </section>

            <section className={sectionClass} aria-label={t('gatewayMcp')}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={titleClass}>{t('gatewayMcp')}</h3>
                <Badge variant={gateway.mcp.hasAtomsystemServer ? 'success' : 'warning'}>
                  {gateway.mcp.configPath}
                </Badge>
              </div>
              <p className={metaClass}>{gateway.mcp.command}</p>
              <pre className={`${metaClass} whitespace-pre-wrap border border-(--border-subtle) rounded-(--radius-sm) p-3`}>
                {gateway.mcp.configText}
              </pre>
              <div>
                <Button variant="secondary" size="sm" onClick={() => void copyMcpConfig()}>
                  {copied ? t('gatewayCopied') : t('gatewayCopyMcp')}
                </Button>
              </div>
            </section>

            <section className={sectionClass} aria-label={t('gatewayDoctor')}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={titleClass}>{t('gatewayDoctor')}</h3>
                <Badge variant={gateway.doctor.fail === 0 ? 'success' : 'destructive'}>
                  {gateway.doctor.pass}✓ {gateway.doctor.warn}! {gateway.doctor.fail}✗
                </Badge>
              </div>
              <ul className="flex flex-col gap-1">
                {gateway.doctor.checks.map((check) => (
                  <li key={check.id} className={metaClass}>
                    {check.status === 'pass' ? '✓' : check.status === 'warn' ? '!' : '✗'}{' '}
                    {check.label} — {check.detail}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className={sectionClass} aria-label={t('gatewayThemes')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className={titleClass}>
                {t('gatewayThemes')} ({gateway.themes.total})
              </h3>
              <Input
                value={themeQuery}
                onChange={(event) => setThemeQuery(event.target.value)}
                placeholder="theme id / name"
                aria-label={t('gatewayThemes')}
                className="w-56 text-xs"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {themes.map((preset) => {
                const isActive = preset.id === gateway.themes.activeThemeId;
                return (
                  <div
                    key={preset.id}
                    className="border border-(--border-subtle) rounded-(--radius-sm) p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-(--text-primary) truncate">
                        {preset.name}
                      </p>
                      <p className={metaClass}>
                        {preset.id} · {preset.mode}
                        {preset.category ? ` · ${preset.category}` : ''}
                      </p>
                    </div>
                    {isActive ? (
                      <Badge variant="success">{t('gatewayActive')}</Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={applyingId !== null}
                        onClick={() => void applyTheme(preset.id)}
                      >
                        {t('gatewayApply')}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
