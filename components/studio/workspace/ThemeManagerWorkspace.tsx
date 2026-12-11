'use client';

import React from 'react';
import { StudioThemeManager } from '@/components/studio/StudioThemeManager';
import { StudioStatusBanner } from '@/components/studio/layout/StudioShell';

export function ThemeManagerWorkspace() {
  return (
    <main className="flex-1 h-full min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col">
      <div className="px-4 sm:px-6 pt-3 shrink-0">
        <StudioStatusBanner />
      </div>
      <div className="flex-1 min-h-0 flex flex-col lg:overflow-hidden">
        <StudioThemeManager />
      </div>
    </main>
  );
}
