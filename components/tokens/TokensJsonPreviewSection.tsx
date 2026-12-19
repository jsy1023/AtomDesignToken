'use client';

import React from 'react';
import { FileCode, Check, Copy, Download, Terminal } from 'lucide-react';
import { Button } from '@/components/ui';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import { getTokensCopy, SupportedLocale, TokenJsonLayerSlice } from './tokensCopy';
import { ATOM_VERSION } from '@/lib/version';

interface TokensJsonPreviewSectionProps {
  locale: SupportedLocale;
  version: string;
  jsonLayer: TokenJsonLayerSlice;
  displayedJsonText: string;
  isDirty: boolean;
  copiedJson: boolean;
  copiedLabel: string;
  jsonCopyLabel: string;
  jsonDownloadLabel: string;
  onSelectLayer: (layer: TokenJsonLayerSlice) => void;
  onResetTheme: () => void;
  onCopyJson: () => void;
  onDownloadCss: () => void;
  onDownloadTailwind: () => void;
  onDownloadJson: () => void;
}

const LAYER_SLICES: readonly TokenJsonLayerSlice[] = ['all', 'palette', 'theme', 'components'];

export function TokensJsonPreviewSection({
  locale,
  version,
  jsonLayer,
  displayedJsonText,
  isDirty,
  copiedJson,
  copiedLabel,
  jsonCopyLabel,
  jsonDownloadLabel,
  onSelectLayer,
  onResetTheme,
  onCopyJson,
  onDownloadCss,
  onDownloadTailwind,
  onDownloadJson,
}: TokensJsonPreviewSectionProps) {
  const copy = (key: Parameters<typeof getTokensCopy>[1]) => getTokensCopy(locale, key);

  return (
    <div className="rounded-(--radius) border border-(--border-subtle) bg-(--bg-primary) overflow-hidden space-y-0">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-(--text-primary)">
            <FileCode className="w-4 h-4 text-(--accent-primary)" />
            <span>tokens/tokens.json</span>
          </div>
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-muted) border border-(--border-subtle)">
            Unified SSOT (palette · theme · components)
          </span>
          <span className="text-[11px] font-mono text-(--text-muted)">
            v{version || ATOM_VERSION}
          </span>
          <div className="flex items-center gap-1 ml-1">
            {LAYER_SLICES.map((layer) => (
              <Button
                key={layer}
                variant={jsonLayer === layer ? 'primary' : 'outline'}
                size="sm"
                onClick={() => onSelectLayer(layer)}
                className="h-6 px-2 text-[11px] font-mono"
              >
                {layer === 'all' ? copy('layerAll') : layer}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetTheme}
              className="text-xs font-medium text-(--text-secondary)"
            >
              {copy('reset')}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onCopyJson}
            className="inline-flex items-center gap-1 text-xs font-semibold"
          >
            {copiedJson ? (
              <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedJson ? copiedLabel : jsonCopyLabel}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onDownloadCss}
            className="inline-flex items-center gap-1 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>atom-ui.css</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onDownloadTailwind}
            className="inline-flex items-center gap-1 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>tailwind.config.ts</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onDownloadJson}
            className="inline-flex items-center gap-1 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{jsonDownloadLabel}</span>
          </Button>
        </div>
      </div>

      {/* Code Viewer */}
      <div className="bg-(--bg-primary)">
        <CodeHighlight
          code={displayedJsonText}
          language="json"
          className="p-4 max-h-[640px]"
        />
      </div>

      {/* Bottom CLI Guide */}
      <div className="px-4 py-2.5 border-t border-(--border-subtle) bg-(--bg-secondary)/30 text-xs text-(--text-secondary) flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Terminal className="w-3.5 h-3.5 text-(--text-muted)" />
          <span>{copy('installCmd')}</span>
        </div>
        <div className="text-[11px] text-(--text-muted)">
          {copy('zeroRuntimeCompat')}
        </div>
      </div>
    </div>
  );
}
