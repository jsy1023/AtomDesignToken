'use client';

/**
 * Homepage composition — "The Living Spec Sheet" (Sprint 2).
 * Five acts, alternating full-bleed bands, one Token X-Ray state shared
 * across the page so the site proves its own zero-hardcoding claim.
 * Counts/version arrive as props computed from the registries on the
 * server (app/[locale]/page.tsx); nothing here hardcodes them.
 */
import React, { useState } from 'react';
import { Header } from '@/components/Header';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { HeroAct } from './HeroAct';
import { AuditAct } from './AuditAct';
import { WorkbenchAct } from './WorkbenchAct';
import { GatewayAct } from './GatewayAct';
import { DirectoryAct } from './DirectoryAct';
import type { HomeStats } from './spec';

export function HomePage({ stats }: { stats: HomeStats }) {
  const { theme } = useThemeEditor();
  const [xray, setXray] = useState(false);
  const brandColor = theme?.color?.primary || 'var(--accent-primary)';

  return (
    <div className="flex min-h-screen flex-col bg-(--bg-primary) text-(--text-primary) transition-colors">
      <Header brandColor={brandColor} />
      <main id="main-content" tabIndex={-1} className="w-full flex-1">
        <HeroAct stats={stats} xray={xray} onToggleXray={setXray} />
        <AuditAct xray={xray} />
        <WorkbenchAct stats={stats} xray={xray} />
        <GatewayAct xray={xray} />
        <DirectoryAct stats={stats} xray={xray} />
      </main>
    </div>
  );
}
