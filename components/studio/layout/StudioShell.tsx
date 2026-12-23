'use client';

import React from 'react';
import { Header } from '@/components/Header';
import { FileWarning, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import { StudioRemoteGuard } from './StudioRemoteGuard';
import { StudioTopBar } from './StudioTopBar';
import { StudioSidebar } from './StudioSidebar';
import { StudioModalsHost } from '@/components/studio/modals/StudioModalsHost';
import { StudioOnboardingWizard } from '@/components/studio/onboarding/StudioOnboardingWizard';

export function StudioStatusBanner() {
  const { statusMessage, saveSuccess } = useStudio();
  if (!statusMessage) return null;

  return (
    <div
      className={`p-3 rounded-(--radius) text-xs font-medium flex items-center gap-2 shrink-0 ${
        saveSuccess
          ? 'bg-(--atom-color-success)/10 text-(--atom-color-success) border border-(--atom-color-success)/20'
          : 'bg-(--accent-primary)/10 text-(--accent-primary) border border-(--accent-primary)/20'
      }`}
    >
      <Sparkles className="w-4 h-4 shrink-0" />
      <span>{statusMessage}</span>
    </div>
  );
}

export function StudioExternalChangeBanner() {
  const { t, externalChange, reloadExternalChanges, dismissExternalChange, isDirty } = useStudio();
  if (!externalChange) return null;

  return (
    <div
      data-testid="studio-external-change-banner"
      role="alert"
      className="shrink-0 flex flex-wrap items-center gap-3 px-4 sm:px-6 py-2.5 bg-(--atom-color-warning)/10 border-b border-(--atom-color-warning)/30 text-xs"
    >
      <FileWarning className="w-4 h-4 shrink-0 text-(--atom-text-warning-accent)" />
      <span className="font-semibold text-(--text-primary)">{t('externalChangeTitle')}</span>
      <span className="text-(--text-secondary) font-mono">
        {t('externalChangeDesc', { files: externalChange.files.join(', ') })}
      </span>
      <span className="flex items-center gap-2 ml-auto">
        <Button
          variant="primary"
          size="sm"
          onClick={() => void reloadExternalChanges()}
          className="text-xs py-1 px-3 h-7 font-bold bg-(--accent-primary) text-(--atom-text-on-primary)"
        >
          {t('externalChangeReload')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={dismissExternalChange}
          className="text-xs py-1 px-3 h-7"
        >
          {t('externalChangeKeep')}
          {isDirty ? ` · ${t('unsavedChanges')}` : ''}
        </Button>
      </span>
    </div>
  );
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  const { isLocalHost, isOnboarding } = useStudio();

  if (isOnboarding && isLocalHost !== false) {
    return (
      <>
        <StudioOnboardingWizard />
        <StudioModalsHost />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col h-screen overflow-hidden">
      <Header />

      {isLocalHost === false ? (
        <StudioRemoteGuard />
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <StudioTopBar />
          <StudioExternalChangeBanner />
          <div className="flex-1 w-full flex flex-col md:flex-row overflow-hidden atom-u-animate-in atom-u-fade-in">
            <StudioSidebar />
            <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col overflow-hidden">{children}</div>
          </div>
        </div>
      )}

      <StudioModalsHost />
    </div>
  );
}
