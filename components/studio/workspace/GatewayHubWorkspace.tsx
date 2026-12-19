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
interface FeedbackReportSummary {
  total: number;
  approved: number;
  rejected: number;
  approvalRate: number;
  rejectionReasons: Array<{ reason: string; count: number }>;
  proposals: Array<{ target: string; evidence: number; action: string }>;
}

export function GatewayHubWorkspace() {
  const { t } = useStudio();
  const [gateway, setGateway] = useState<StudioGatewayStatus | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [themeQuery, setThemeQuery] = useState('');
  const [feedbackReport, setFeedbackReport] = useState<FeedbackReportSummary | null>(null);
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackReasons, setFeedbackReasons] = useState('');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [recordingDecision, setRecordingDecision] = useState<'approve' | 'reject' | null>(null);
  const [feedbackStatus, setFeedbackStatus] = useState('');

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

  const loadFeedback = useCallback(async () => {
    try {
      const res = await fetch('/api/studio/feedback');
      const data = await res.json();
      if (data.success) setFeedbackReport(data.report as FeedbackReportSummary);
    } catch {
      // Public web has no local feedback API; the panel only renders
      // inside the gateway block, which already requires the local API.
    }
  }, []);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const recordJudgment = async (decision: 'approve' | 'reject') => {
    const subject = feedbackSubject.trim();
    if (!subject) {
      setFeedbackStatus(t('feedbackSubjectRequired'));
      return;
    }
    setRecordingDecision(decision);
    try {
      const reasons = feedbackReasons
        .split(',')
        .map((reason) => reason.trim())
        .filter(Boolean);
      const res = await fetch('/api/studio/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          decision,
          reasons,
          note: feedbackNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'feedback record failed');
      setFeedbackReport(data.report as FeedbackReportSummary);
      setFeedbackStatus(t('feedbackRecorded'));
      setFeedbackReasons('');
      setFeedbackNote('');
    } catch (err) {
      setFeedbackStatus(err instanceof Error ? err.message : 'feedback record failed');
    } finally {
      setRecordingDecision(null);
    }
  };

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

          <section className={sectionClass} aria-label={t('feedbackTitle')}>
            <h3 className={titleClass}>{t('feedbackTitle')}</h3>
            <p className="text-xs text-(--text-secondary)">{t('feedbackDesc')}</p>
            <div className="flex flex-col gap-2">
              <Input
                value={feedbackSubject}
                onChange={(event) => setFeedbackSubject(event.target.value)}
                placeholder={t('feedbackSubject')}
                aria-label={t('feedbackSubject')}
                className="text-xs"
              />
              <Input
                value={feedbackReasons}
                onChange={(event) => setFeedbackReasons(event.target.value)}
                placeholder={t('feedbackReasons')}
                aria-label={t('feedbackReasons')}
                className="text-xs"
              />
              <Input
                value={feedbackNote}
                onChange={(event) => setFeedbackNote(event.target.value)}
                placeholder={t('feedbackNote')}
                aria-label={t('feedbackNote')}
                className="text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="success"
                size="sm"
                disabled={recordingDecision !== null}
                onClick={() => void recordJudgment('approve')}
              >
                {t('feedbackApprove')}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={recordingDecision !== null}
                onClick={() => void recordJudgment('reject')}
              >
                {t('feedbackReject')}
              </Button>
              {feedbackStatus && <span className={metaClass}>{feedbackStatus}</span>}
            </div>
            {feedbackReport && (
              <>
                <p className={metaClass}>
                  {t('feedbackSummary', {
                    total: feedbackReport.total,
                    approved: feedbackReport.approved,
                    rejected: feedbackReport.rejected,
                    rate: Math.round(feedbackReport.approvalRate * 100),
                  })}
                  {feedbackReport.rejectionReasons.length > 0
                    ? ` · ${feedbackReport.rejectionReasons
                        .slice(0, 5)
                        .map((entry) => `${entry.reason}×${entry.count}`)
                        .join(', ')}`
                    : ''}
                </p>
                {feedbackReport.proposals.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    {feedbackReport.proposals.map((proposal) => (
                      <li key={proposal.target} className={metaClass}>
                        {proposal.action}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </>
      )}
    </main>
  );
}
