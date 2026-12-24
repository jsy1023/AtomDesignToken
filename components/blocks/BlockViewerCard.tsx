'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Badge } from '@/components/ui';
import {
  Code2,
  Eye,
  Copy,
  Check,
  Monitor,
  Tablet,
  Smartphone,
  Terminal,
  Maximize2,
  FileCode2,
  FileType2,
  GripVertical,
} from 'lucide-react';
import { BlockItem } from '@/lib/data/blocks';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import { useI18n } from '@/lib/i18n';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import {
  BLOCK_PREVIEW_HEIGHT_MESSAGE,
  BLOCK_PREVIEW_READY_MESSAGE,
  BLOCK_PREVIEW_THEME_MESSAGE,
} from './blockPreviewProtocol';

interface BlockViewerCardProps {
  block: BlockItem;
}

type ViewerMode = 'preview' | 'code';
type CodeLang = 'react' | 'html';
type Viewport = 'desktop' | 'tablet' | 'mobile';

// Runtime preview widths (not design tokens): the resizer range and the
// named viewport presets the toolbar jumps to.
const MIN_PREVIEW_WIDTH = 320;
const KEYBOARD_STEP = 16;
const KEYBOARD_LARGE_STEP = 64;
const FALLBACK_FRAME_HEIGHT = 480;

const VIEWPORTS: { id: Viewport; label: string; width: number | null; Icon: typeof Monitor }[] = [
  { id: 'desktop', label: 'Desktop 100%', width: null, Icon: Monitor },
  { id: 'tablet', label: 'Tablet 768px', width: 768, Icon: Tablet },
  { id: 'mobile', label: 'Mobile 390px', width: 390, Icon: Smartphone },
];

export function BlockViewerCard({ block }: BlockViewerCardProps) {
  const { t, locale } = useI18n();
  const { theme } = useThemeEditor();
  const [mode, setMode] = useState<ViewerMode>('preview');
  const [codeLang, setCodeLang] = useState<CodeLang>('react');
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  // null = fill the stage (100%); a number is the dragged/preset px width.
  const [widthPx, setWidthPx] = useState<number | null>(null);
  const [stageWidth, setStageWidth] = useState(0);
  const [frameHeight, setFrameHeight] = useState(FALLBACK_FRAME_HEIGHT);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const cliCommand = `npx atomsystem add ${block.id}`;
  const code = codeLang === 'react' ? block.codeSnippets.react : block.codeSnippets.htmlCss;
  const codeFileName = codeLang === 'react' ? `${block.id}.tsx` : `${block.id}.html`;
  const viewHref = `/${locale}/blocks/view/${block.id}`;
  const displayWidth =
    stageWidth > 0 ? Math.min(widthPx ?? stageWidth, stageWidth) : (widthPx ?? 0);

  const clampWidth = useCallback(
    (width: number) => {
      const max = stageWidth > 0 ? stageWidth : width;
      return Math.round(Math.min(Math.max(width, Math.min(MIN_PREVIEW_WIDTH, max)), max));
    },
    [stageWidth],
  );

  // Measure the stage so 100% and the px readout share one source of truth.
  useEffect(() => {
    if (!stageRef.current) return;
    const observer = new ResizeObserver((entries) => {
      setStageWidth(Math.floor(entries[0].contentRect.width));
    });
    observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, [mode]);

  // The preview iframe is sandboxed to an opaque origin; the current theme
  // reaches it only through this message (see blockPreviewProtocol).
  const sendTheme = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: BLOCK_PREVIEW_THEME_MESSAGE, theme },
      '*',
    );
  }, [theme]);

  useEffect(() => {
    sendTheme();
  }, [sendTheme, mode]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown; height?: unknown } | null;
      if (data?.type === BLOCK_PREVIEW_READY_MESSAGE) {
        sendTheme();
      } else if (data?.type === BLOCK_PREVIEW_HEIGHT_MESSAGE && typeof data.height === 'number') {
        setFrameHeight(Math.min(Math.max(Math.ceil(data.height), 120), 2400));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendTheme]);

  const selectViewport = (id: Viewport, width: number | null) => {
    setViewport(id);
    setWidthPx(width === null ? null : clampWidth(width));
  };

  const onHandlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    dragRef.current = { startX: event.clientX, startWidth: displayWidth };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    // The frame is centered, so the right grip tracks the pointer when the
    // width changes by twice the pointer delta.
    const next = dragRef.current.startWidth + (event.clientX - dragRef.current.startX) * 2;
    setWidthPx(clampWidth(next));
    setViewport('desktop');
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const onHandleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = (event.shiftKey ? KEYBOARD_LARGE_STEP : KEYBOARD_STEP) *
      (event.key === 'ArrowRight' ? 1 : -1);
    setWidthPx(clampWidth(displayWidth + step));
    setViewport('desktop');
  };

  const copy = (text: string, done: () => void) => {
    navigator.clipboard.writeText(text);
    done();
    setTimeout(() => {
      setCopiedCode(false);
      setCopiedCli(false);
      setCopiedToken(null);
    }, 2000);
  };

  const segmentButton = (active: boolean) =>
    `atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-px-2-5 atom-u-py-1 atom-u-text-xs atom-u-font-medium atom-u-h-auto ${active ? '' : 'atom-u-text-text-secondary'}`;

  return (
    <Card id={block.id} className="atom-u-scroll-mt-20 atom-u-overflow-hidden">
      {/* Toolbar: title + id, preview/code, viewport, CLI copy, detail link */}
      <div className="atom-u-px-4 atom-u-py-3 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-3">
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {/* role=heading instead of a bare h2: theme typography injection
              targets the h2 element selector (28px !important in dark
              presets), which would blow up this toolbar chrome title. */}
          <span
            role="heading"
            aria-level={2}
            className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary atom-u-truncate"
          >
            {block.title}
          </span>
          <Badge variant="neutral" className="atom-u-font-mono atom-u-text-xs atom-u-shrink-0">
            {block.id}
          </Badge>
        </div>

        <div className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-2">
          {/* Preview | Code segment */}
          <div className="atom-u-flex atom-u-items-center atom-u-gap-0-5 atom-u-bg-bg-secondary atom-u-p-0-5 atom-u-rounded atom-u-border atom-u-border-border-subtle">
            <Button
              variant={mode === 'preview' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setMode('preview')}
              data-tab="preview"
              aria-pressed={mode === 'preview'}
              className={segmentButton(mode === 'preview')}
            >
              <Eye className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>{t('blocks.preview')}</span>
            </Button>
            <Button
              variant={mode === 'code' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setMode('code')}
              data-tab="code"
              aria-pressed={mode === 'code'}
              className={segmentButton(mode === 'code')}
            >
              <Code2 className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>{t('blocks.code')}</span>
            </Button>
          </div>

          {/* React | HTML sub-toggle (code mode) */}
          {mode === 'code' && (
            <div className="atom-u-flex atom-u-items-center atom-u-gap-0-5 atom-u-bg-bg-secondary atom-u-p-0-5 atom-u-rounded atom-u-border atom-u-border-border-subtle">
              <Button
                variant={codeLang === 'react' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCodeLang('react')}
                data-tab="react"
                aria-pressed={codeLang === 'react'}
                className={segmentButton(codeLang === 'react')}
              >
                <span>React</span>
              </Button>
              <Button
                variant={codeLang === 'html' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCodeLang('html')}
                data-tab="html"
                aria-pressed={codeLang === 'html'}
                className={segmentButton(codeLang === 'html')}
              >
                <span>HTML</span>
              </Button>
            </div>
          )}

          {/* Viewport switch (preview mode) */}
          {mode === 'preview' && (
            <div className="atom-u-hidden atom-u-sm-flex atom-u-items-center atom-u-gap-0-5 atom-u-bg-bg-secondary atom-u-p-0-5 atom-u-rounded atom-u-border atom-u-border-border-subtle">
              {VIEWPORTS.map(({ id, label, width, Icon }) => (
                <Button
                  key={id}
                  variant={viewport === id ? 'primary' : 'ghost'}
                  size="sm"
                  isIconOnly
                  onClick={() => selectViewport(id, width)}
                  title={label}
                  aria-label={label}
                  aria-pressed={viewport === id}
                  className="atom-u-p-1 atom-u-h-auto"
                >
                  <Icon className="atom-u-w-3-5 atom-u-h-3-5" />
                </Button>
              ))}
            </div>
          )}

          {/* CLI install copy */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => copy(cliCommand, () => setCopiedCli(true))}
            title={cliCommand}
            aria-label={cliCommand}
            className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-text-xs atom-u-font-mono"
          >
            <Terminal className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-primary" />
            <span className="atom-u-hidden atom-u-lg-flex">
              {copiedCli ? `✓ ${t('blocks.copied')}` : cliCommand}
            </span>
            {copiedCli && <span className="atom-u-lg-hidden">✓</span>}
          </Button>

          {/* Standalone preview in a new tab */}
          <Link
            href={viewHref}
            target="_blank"
            rel="noopener noreferrer"
            title={t('blocks.openInNewTab')}
            aria-label={t('blocks.openInNewTab')}
            className="atom-u-flex atom-u-items-center atom-u-p-1-5 atom-u-rounded atom-u-border atom-u-border-border-subtle atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-transition-colors"
          >
            <Maximize2 className="atom-u-w-3-5 atom-u-h-3-5" />
            <span className="atom-sr-only">{t('accessibility.opensInNewTab')}</span>
          </Link>
        </div>
      </div>

      {/* Stage */}
      {mode === 'preview' ? (
        <div className="atom-u-p-4 atom-u-sm-p-6 atom-u-bg-bg-secondary-30">
          <div ref={stageRef} className="atom-u-w-full">
            {/* Live px width readout */}
            <div className="atom-u-flex atom-u-justify-end atom-u-mb-2">
              <span
                data-preview-width
                className="atom-u-text-xs atom-u-font-mono atom-u-text-text-secondary"
              >
                {displayWidth > 0 ? `${displayWidth}px` : '100%'}
              </span>
            </div>
            <div
              className="atom-u-relative atom-u-mx-auto atom-u-border atom-u-border-border-strong atom-u-rounded-lg atom-u-bg-bg-primary"
              style={{ width: widthPx === null ? '100%' : `${displayWidth}px` }}
            >
              {/* Isolated preview document: media queries respond to the
                  real frame width. sandbox="allow-scripts" gives it an
                  opaque origin, so it cannot touch this page; theme and
                  height cross only via postMessage. */}
              <iframe
                ref={iframeRef}
                src={`${viewHref}?embed=1`}
                title={block.title}
                loading="lazy"
                sandbox="allow-scripts"
                onLoad={sendTheme}
                className={`atom-u-block atom-u-w-full atom-u-border-0 atom-u-rounded-lg ${
                  dragging ? 'atom-u-pointer-events-none' : ''
                }`}
                style={{ height: `${frameHeight}px` }}
              />
              {/* Drag grip: 1px edge line with a grabbable handle */}
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                role="slider"
                aria-label={t('blocks.resizePreview')}
                aria-valuemin={MIN_PREVIEW_WIDTH}
                aria-valuemax={stageWidth || undefined}
                aria-valuenow={displayWidth || undefined}
                aria-valuetext={displayWidth > 0 ? `${displayWidth}px` : undefined}
                title={t('blocks.resizePreview')}
                onPointerDown={onHandlePointerDown}
                onPointerMove={onHandlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onKeyDown={onHandleKeyDown}
                className="atom-u-absolute atom-u-top-0 atom-u-right-0 atom-u-h-full atom-u-w-4 atom-u-p-0 atom-u-flex atom-u-items-center atom-u-justify-center atom-u-cursor-ew-resize atom-u-touch-none atom-u-select-none atom-u-text-text-muted atom-u-border-r atom-u-border-border-strong atom-u-rounded-lg"
                style={{ transform: 'translateX(50%)' }}
              >
                <GripVertical className="atom-u-w-3-5 atom-u-h-3-5" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="atom-u-flex atom-u-flex-col atom-u-md-flex-row atom-u-bg-bg-primary">
          {/* File tree */}
          <div className="atom-u-md-w-56 atom-u-shrink-0 atom-u-border-r atom-u-border-border-subtle atom-u-bg-bg-secondary-30 atom-u-p-3">
            <p className="atom-u-text-xs atom-u-font-semibold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-muted atom-u-mb-2">
              {t('blocks.files')}
            </p>
            <p className="atom-u-text-xs atom-u-font-mono atom-u-text-text-muted atom-u-mb-1">components/blocks/</p>
            <div className="atom-u-flex atom-u-flex-col atom-u-gap-0-5 atom-u-pl-4">
              <Button
                variant={codeLang === 'react' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setCodeLang('react')}
                className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-justify-start atom-u-text-xs atom-u-font-mono atom-u-text-left"
              >
                <FileCode2 className="atom-u-w-3-5 atom-u-h-3-5 atom-u-shrink-0" />
                <span className="atom-u-truncate">{`${block.id}.tsx`}</span>
              </Button>
              <Button
                variant={codeLang === 'html' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setCodeLang('html')}
                className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-justify-start atom-u-text-xs atom-u-font-mono atom-u-text-left"
              >
                <FileCode2 className="atom-u-w-3-5 atom-u-h-3-5 atom-u-shrink-0" />
                <span className="atom-u-truncate">{`${block.id}.html`}</span>
              </Button>
              <span className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-px-2-5 atom-u-py-1 atom-u-text-xs atom-u-font-mono atom-u-text-text-muted">
                <FileType2 className="atom-u-w-3-5 atom-u-h-3-5 atom-u-shrink-0" />
                <span className="atom-u-truncate">css/atom-ui.css</span>
              </span>
            </div>
          </div>

          {/* Code viewer */}
          <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-overflow-hidden">
            <div className="atom-u-px-4 atom-u-py-2 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-text-xs atom-u-font-mono atom-u-text-text-secondary atom-u-flex atom-u-justify-between atom-u-items-center atom-u-gap-2">
              <span className="atom-u-truncate">{codeFileName}</span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => copy(code, () => setCopiedCode(true))}
                className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-text-xs atom-u-font-medium atom-u-shrink-0"
              >
                {copiedCode ? (
                  <>
                    <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success" />
                    <span className="atom-u-text-color-success atom-u-font-semibold">
                      {t('blocks.copied')}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />
                    <span>{t('blocks.copyCode')}</span>
                  </>
                )}
              </Button>
            </div>
            <CodeHighlight
              code={code}
              language={codeLang === 'react' ? 'tsx' : 'html'}
              className="atom-u-p-4 atom-u-max-h-480px"
            />
          </div>
        </div>
      )}

      {/* Meta footer: tokens (click to copy) + components + detail link */}
      <div className="atom-u-px-4 atom-u-py-2-5 atom-u-bg-bg-primary atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-4 atom-u-text-xs atom-u-text-text-secondary">
        <span className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-4">
        <span className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-1-5">
          <span className="atom-u-text-text-muted">{t('blocks.tokensUsed')}</span>
          {block.tokensUsed.map((token) => (
            <Button
              key={token}
              variant="ghost"
              size="sm"
              onClick={() => copy(`var(${token})`, () => setCopiedToken(token))}
              title={`var(${token})`}
              className="atom-u-font-mono atom-u-text-xs atom-u-px-1-5 atom-u-py-0-5 atom-u-h-auto atom-u-rounded atom-u-bg-bg-secondary atom-u-text-text-primary atom-u-border atom-u-border-border-subtle"
            >
              {copiedToken === token ? `✓ ${token}` : token}
            </Button>
          ))}
        </span>
        <span className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-gap-1-5">
          <span className="atom-u-text-text-muted">{t('blocks.componentsUsed')}</span>
          {block.componentsUsed.map((comp) => (
            <Link
              key={comp}
              href={`/components/${comp.toLowerCase()}`}
              className="atom-u-font-mono atom-u-text-xs atom-u-font-medium atom-u-text-text-primary atom-u-hover-underline"
            >
              {comp}
            </Link>
          ))}
        </span>
        </span>
        <Link
          href={`/blocks/${block.id}`}
          className="atom-u-text-xs atom-u-font-medium atom-u-text-text-primary atom-u-hover-underline atom-u-shrink-0"
        >
          {`${t('blocks.detailDocs')} →`}
        </Link>
      </div>
    </Card>
  );
}
