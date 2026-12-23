'use client';

import React from 'react';
import { Button } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import type { PaletteUsageFilter } from '@/lib/services/paletteWorkbench';
import { Redo2, Undo2 } from 'lucide-react';

/**
 * Usage/contrast audit filter chips plus token-edit undo/redo.
 * Counts come from the context audit (local bindings merged with the
 * local studio API when it answered).
 */
export function PaletteAuditBar() {
  const {
    t,
    paletteUsageFilter,
    setPaletteUsageFilter,
    paletteAuditCounts,
    tokenUsageSource,
    canUndoPalette,
    canRedoPalette,
    undoPaletteEdit,
    redoPaletteEdit,
  } = useStudio();

  const chips: Array<{ id: PaletteUsageFilter; label: string; count: number }> = [
    { id: 'all', label: t('paletteFilterAll'), count: paletteAuditCounts.all },
    { id: 'used', label: t('paletteFilterUsed'), count: paletteAuditCounts.used },
    { id: 'unused', label: t('paletteFilterUnused'), count: paletteAuditCounts.unused },
    { id: 'contrast', label: t('paletteFilterContrast'), count: paletteAuditCounts.contrast },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="palette-audit-bar">
      {chips.map((chip) => (
        <Button
          key={chip.id}
          variant={paletteUsageFilter === chip.id ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setPaletteUsageFilter(chip.id)}
          className="text-xs"
          aria-pressed={paletteUsageFilter === chip.id}
        >
          <span>{chip.label}</span>
          <span className="font-mono">{chip.count}</span>
        </Button>
      ))}
      <span className="text-xs text-(--text-muted)">
        {tokenUsageSource === 'api' ? t('paletteUsageApi') : t('paletteUsageLocal')}
      </span>
      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={undoPaletteEdit}
          disabled={!canUndoPalette}
          className="text-xs flex items-center gap-1.5"
          title="Ctrl+Z"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>{t('paletteUndo')}</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={redoPaletteEdit}
          disabled={!canRedoPalette}
          className="text-xs flex items-center gap-1.5"
          title="Ctrl+Shift+Z"
        >
          <Redo2 className="w-3.5 h-3.5" />
          <span>{t('paletteRedo')}</span>
        </Button>
      </div>
    </div>
  );
}
