'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui';
import {
  ComponentInteractiveStatus,
  ComponentTypeSpec,
  ComponentVariable,
} from '@/lib/data/studioData';
import {
  STUDIO_PREVIEW_REGISTRY,
  computeStatusWrapperStyle,
  resolveStudioPreviewRenderer,
} from './previews';

export interface StudioLivePreviewProps {
  componentId: string;
  variable: ComponentVariable;
  type?: ComponentTypeSpec;
  typeId?: string;
  size?: 'sm' | 'md' | 'lg';
  iconSlot?: 'none' | 'left' | 'right' | 'icon-only';
  getPaletteValue: (paletteId: string) => string;
  status?: ComponentInteractiveStatus;
}

export function StudioLivePreview({
  componentId,
  variable,
  type,
  typeId: typeIdProp,
  size = 'md',
  iconSlot = 'none',
  getPaletteValue,
  status = 'default',
}: StudioLivePreviewProps) {
  const locale = useLocale();
  const b = variable?.tokenBindings || {};
  const activeTypeId = (type?.id || typeIdProp || variable?.type?.id || '').toLowerCase();

  const {
    isHover,
    isActive,
    isFocus,
    isDisabled,
    isLoading,
    statusWrapperStyle,
  } = computeStatusWrapperStyle(status);

  const PreviewRenderer = resolveStudioPreviewRenderer(componentId);
  const isBuiltInPreview = Object.prototype.hasOwnProperty.call(
    STUDIO_PREVIEW_REGISTRY,
    componentId.toLowerCase()
  );

  const [codePreviewPath, setCodePreviewPath] = useState<string | null>(null);
  const [preferCodePreview, setPreferCodePreview] = useState<boolean>(!isBuiltInPreview);
  const [iframeHeight, setIframeHeight] = useState<number>(260);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setPreferCodePreview(!isBuiltInPreview);
    setCodePreviewPath(null);
    let cancelled = false;
    fetch(`/api/studio/component-preview-meta?component=${encodeURIComponent(componentId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.available && typeof data.relPath === 'string') {
          setCodePreviewPath(data.relPath);
        }
      })
      .catch(() => {
        // Non-local or static mode: gracefully fall back to built-in preview
      });
    return () => {
      cancelled = true;
    };
  }, [componentId, isBuiltInPreview]);

  const sendUpdateToIframe = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const rootStyle = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null;
    const cssVars: Record<string, string> = {};
    if (rootStyle) {
      [
        '--bg-primary',
        '--bg-secondary',
        '--text-primary',
        '--text-secondary',
        '--accent-primary',
        '--border-subtle',
        '--border-strong',
        '--radius',
        '--radius-lg',
        '--radius-xl',
        '--atom-color-success',
        '--atom-color-destructive',
        '--atom-color-warning',
      ].forEach((varName) => {
        const val = rootStyle.getPropertyValue(varName).trim();
        if (val) cssVars[varName] = val;
      });
    }
    win.postMessage(
      {
        type: 'ATOM_PREVIEW_UPDATE',
        cssVars,
        props: {
          variant: variable?.id || activeTypeId || 'primary',
          componentType: type?.id || activeTypeId || undefined,
          size,
          disabled: isDisabled,
        },
      },
      '*'
    );
  };

  useEffect(() => {
    sendUpdateToIframe();
  });

  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      if (ev.data?.type === 'ATOM_PREVIEW_HEIGHT' && typeof ev.data.height === 'number') {
        setIframeHeight(Math.min(Math.max(ev.data.height + 8, 160), 680));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  if (codePreviewPath && (preferCodePreview || !isBuiltInPreview)) {
    return (
      <div className="w-full flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-(--text-secondary)">
          <span className="font-mono truncate">Live Code: {codePreviewPath}</span>
          {isBuiltInPreview && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPreferCodePreview(false)}
              className="text-xs h-auto py-0.5 px-1.5 underline shrink-0"
            >
              {locale === 'ko' ? '시뮬레이터 보기' : 'Simulator'}
            </Button>
          )}
        </div>
        <iframe
          ref={iframeRef}
          title={`Live preview for ${componentId}`}
          sandbox="allow-scripts"
          src={`/api/studio/preview-frame?component=${encodeURIComponent(componentId)}`}
          onLoad={sendUpdateToIframe}
          style={{ height: `${iframeHeight}px` }}
          className="w-full rounded-(--radius) border border-(--border-subtle) bg-(--bg-primary) transition-[height] duration-150"
        />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-2">
      {codePreviewPath && isBuiltInPreview && (
        <div className="w-full flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPreferCodePreview(true)}
            className="text-xs font-mono h-auto py-0.5 px-1.5 text-(--accent-primary) underline"
          >
            {locale === 'ko' ? `실제 코드 렌더링 (${codePreviewPath})` : `Render Live Code (${codePreviewPath})`}
          </Button>
        </div>
      )}
      <PreviewRenderer
      componentId={componentId}
      variable={variable}
      type={type}
      typeId={typeIdProp}
      activeTypeId={activeTypeId}
      size={size}
      iconSlot={iconSlot}
      getPaletteValue={getPaletteValue}
      status={status}
      locale={locale}
      b={b}
      statusWrapperStyle={statusWrapperStyle}
      isHover={isHover}
      isActive={isActive}
      isFocus={isFocus}
      isDisabled={isDisabled}
      isLoading={isLoading}
    />
    </div>
  );
}
