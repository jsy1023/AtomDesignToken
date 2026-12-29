'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { StudioStatusBanner } from '@/components/studio/layout/StudioShell';
import { useStudio } from '@/components/studio/context/StudioContext';
import { GatewayStepper } from '@/components/studio/gateway/gatewayShared';
import {
  GatewayMcpCard,
  GatewaySsotCard,
  GatewayStudioCard,
} from '@/components/studio/gateway/GatewayStepCards';
import { FigmaSyncMatrix } from '@/components/studio/gateway/FigmaSyncMatrix';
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
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState('');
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

  const runGatewayAction = async (
    action: string,
    run: () => Promise<string>
  ) => {
    setBusyAction(action);
    setActionStatus('');
    try {
      setActionStatus(await run());
    } catch (err) {
      setActionStatus(err instanceof Error ? err.message : 'gateway action failed');
    } finally {
      setBusyAction(null);
    }
  };

  const createMcp = () =>
    runGatewayAction('mcp', async () => {
      const res = await fetch('/api/studio/gateway/mcp', { method: 'POST' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || '.mcp.json write failed');
      setGateway(data.gateway as StudioGatewayStatus);
      return data.created ? t('gatewayMcpCreated') : t('gatewayMcpMerged');
    });

  const refreshManifest = () =>
    runGatewayAction('refresh-manifest', async () => {
      const res = await fetch('/api/studio/gateway/refresh-manifest', { method: 'POST' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'manifest refresh failed');
      setGateway(data.gateway as StudioGatewayStatus);
      return t('gatewayManifestRefreshed');
    });

  const downloadDtcg = () =>
    runGatewayAction('dtcg', async () => {
      const res = await fetch('/api/studio/gateway/figma-variables');
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Figma variables export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'atom-figma-variables.json';
      anchor.click();
      URL.revokeObjectURL(url);
      return t('gatewayDownloadDtcg');
    });

  const applyTheme = async (themeId: string) => {
    setApplyingId(themeId);
    setActionStatus('');
    try {
      const res = await fetch('/api/studio/gateway/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'theme apply failed');
      setGateway(data.status as StudioGatewayStatus);
      // Semantic edits the active preset was covering are reverted to the
      // preset value by the apply; report them like the CLI/MCP do instead
      // of a plain success.
      const overwritten = Array.isArray(data.overwrittenSemantic)
        ? (data.overwrittenSemantic as Array<{
            semanticPath?: unknown;
            semanticValue?: unknown;
          }>)
        : [];
      const specErrors = Array.isArray(data.specErrors)
        ? (data.specErrors as Array<{ file?: unknown; errors?: unknown }>)
        : [];
      setActionStatus(
        [
          t('gatewayThemeApplied'),
          ...overwritten.map((entry) =>
            t('gatewayThemeOverwritten', {
              path: String(entry.semanticPath ?? ''),
              value: String(entry.semanticValue ?? ''),
            })
          ),
          ...specErrors.map((entry) =>
            t('gatewayThemeSpecError', {
              file: String(entry.file ?? ''),
              errors: Array.isArray(entry.errors) ? entry.errors.join('; ') : '',
            })
          ),
        ].join(' ')
      );
    } catch (err) {
      setActionStatus(err instanceof Error ? err.message : 'theme apply failed');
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
          <GatewayStepper gateway={gateway} />
          {actionStatus && (
            <p className="text-xs text-(--text-secondary) border border-(--border-subtle) rounded-(--radius-sm) px-3 py-2" role="status">
              {actionStatus}
            </p>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <GatewayStudioCard gateway={gateway} />
            <GatewaySsotCard
              gateway={gateway}
              busy={busyAction !== null}
              onRefreshManifest={() => void refreshManifest()}
            />
          </div>
          <FigmaSyncMatrix
            gateway={gateway}
            busy={busyAction !== null}
            onDownloadDtcg={() => void downloadDtcg()}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <GatewayMcpCard
              gateway={gateway}
              busy={busyAction !== null}
              onCreateMcp={() => void createMcp()}
            />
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
              <div>
                <h3 className={titleClass}>
                  {t('gatewayThemes')} ({gateway.themes.total})
                </h3>
                <p className="text-xs text-(--text-secondary) mt-0.5">
                  {t('gatewayThemesDesc')}
                </p>
              </div>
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
