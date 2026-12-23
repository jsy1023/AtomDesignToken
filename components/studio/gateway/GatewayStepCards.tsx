'use client';

import React, { useState } from 'react';
import { Badge, Button } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import {
  GatewayStepHeader,
  gatewayMetaClass,
  gatewaySectionClass,
  type GatewayStatus,
} from './gatewayShared';

/** Step 1: this local studio process itself. */
export function GatewayStudioCard({ gateway }: { gateway: GatewayStatus }) {
  const { t, locale } = useStudio();
  const address = gateway.studio.port
    ? `${gateway.studio.host}:${gateway.studio.port}`
    : gateway.studio.host;
  return (
    <section className={gatewaySectionClass} aria-label={t('gatewayStepStudio')}>
      <GatewayStepHeader
        step={1}
        title={t('gatewayStepStudio')}
        badge={<Badge variant="success">{t('gatewayRunning')}</Badge>}
      />
      <p className={gatewayMetaClass}>{address}</p>
      <p className="text-xs text-(--text-secondary)">
        {gateway.studio.lastSsotSavedAt
          ? t('gatewayLastSaved', {
              time: new Date(gateway.studio.lastSsotSavedAt).toLocaleString(locale),
            })
          : t('gatewayNeverSaved')}
      </p>
    </section>
  );
}

/** Step 2: SSOT files + manifest drift, with one-click recovery. */
export function GatewaySsotCard({
  gateway,
  busy,
  onRefreshManifest,
}: {
  gateway: GatewayStatus;
  busy: boolean;
  onRefreshManifest: () => void;
}) {
  const { t } = useStudio();
  const { ssot } = gateway;
  return (
    <section className={gatewaySectionClass} aria-label={t('gatewayStepSsot')}>
      <GatewayStepHeader
        step={2}
        title={t('gatewayStepSsot')}
        badge={
          <Badge variant={ssot.driftOk ? 'success' : 'warning'}>
            {ssot.driftOk ? t('gatewayDriftOk') : t('gatewayDriftBad')}
          </Badge>
        }
      />
      <p className={gatewayMetaClass}>
        {ssot.tokensExists ? '✓' : '✗'} {ssot.tokensPath}
        <br />
        {ssot.cssExists ? '✓' : '✗'} {ssot.cssPath}
        <br />
        {ssot.manifestExists ? '✓' : '✗'} {ssot.manifestPath} · {ssot.contentHash.slice(0, 12)}
      </p>
      <p className={gatewayMetaClass}>
        components {ssot.installedComponentCount}/{ssot.componentCount} · tokens {ssot.tokenCount}{' '}
        · templates {ssot.templateCount}
      </p>
      {ssot.malformedSsotFiles.length > 0 && (
        <p className="text-xs text-(--atom-color-destructive)">
          {ssot.malformedSsotFiles.join(', ')}
        </p>
      )}
      {(ssot.changedPaths.length > 0 || ssot.missingPaths.length > 0) && (
        <div>
          <p className="text-xs font-semibold text-(--text-primary)">
            {t('gatewayChangedFiles')}
          </p>
          <p className={gatewayMetaClass}>
            {[...ssot.changedPaths, ...ssot.missingPaths].join(', ')}
          </p>
        </div>
      )}
      <p className={gatewayMetaClass}>
        {ssot.instructions
          .map((entry) => `${entry.inSync ? '✓' : entry.present ? '↻' : '—'} ${entry.file}`)
          .join(' · ')}
      </p>
      <div>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRefreshManifest}>
          {t('gatewayRefreshManifest')}
        </Button>
      </div>
    </section>
  );
}

/** Step 4: MCP config AI agents connect with. */
export function GatewayMcpCard({
  gateway,
  busy,
  onCreateMcp,
}: {
  gateway: GatewayStatus;
  busy: boolean;
  onCreateMcp: () => void;
}) {
  const { t } = useStudio();
  const [copied, setCopied] = useState(false);
  const { mcp } = gateway;

  const copyMcpConfig = async () => {
    await navigator.clipboard.writeText(mcp.configText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className={gatewaySectionClass} aria-label={t('gatewayStepMcp')}>
      <GatewayStepHeader
        step={4}
        title={t('gatewayStepMcp')}
        badge={
          <Badge variant={mcp.hasAtomsystemServer ? 'success' : 'warning'}>
            {mcp.configPath}
          </Badge>
        }
      />
      <p className="text-xs text-(--text-secondary)">
        {mcp.configMalformed
          ? t('gatewayMcpMalformed')
          : !mcp.configExists
            ? t('gatewayMcpMissing')
            : mcp.hasAtomsystemServer
              ? t('gatewayMcpRegistered')
              : t('gatewayMcpNotRegistered')}
      </p>
      <p className={gatewayMetaClass}>{mcp.command}</p>
      <pre
        className={`${gatewayMetaClass} whitespace-pre-wrap border border-(--border-subtle) rounded-(--radius-sm) p-3`}
      >
        {mcp.configText}
      </pre>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          disabled={busy || mcp.configMalformed}
          onClick={onCreateMcp}
        >
          {t('gatewayMcpCreate')}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void copyMcpConfig()}>
          {copied ? t('gatewayCopied') : t('gatewayCopyMcp')}
        </Button>
      </div>
    </section>
  );
}
