'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { ArrowLeft, Check, Moon, Sun, Terminal } from 'lucide-react';
import type { BlockItem } from '@/lib/data/blocks';
import { renderBlockComponent, type BlockLocale } from './renderBlockComponent';
import { useI18n } from '@/lib/i18n';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { applyThemeToDOM } from '@/lib/services/themeEngine';
import {
  BLOCK_PREVIEW_HEIGHT_MESSAGE,
  BLOCK_PREVIEW_READY_MESSAGE,
  BLOCK_PREVIEW_THEME_MESSAGE,
  isSafePreviewTheme,
} from './blockPreviewProtocol';

interface BlockStandalonePreviewProps {
  block: BlockItem;
  locale: BlockLocale;
  /** Embedded in the /blocks showcase iframe: no floating bar, report height. */
  embed: boolean;
}

/**
 * Standalone block preview (/blocks/view/[id]): the block alone on the
 * full screen, plus a restrained floating bar (back to docs, light/dark,
 * CLI copy). In embed mode it is the isolated iframe document behind the
 * showcase resizer, so media queries respond to the real frame width and
 * the parent theme arrives over postMessage.
 */
export function BlockStandalonePreview({ block, locale, embed }: BlockStandalonePreviewProps) {
  const { t } = useI18n();
  const { colorMode, toggleColorMode } = useThemeEditor();
  const [copiedCli, setCopiedCli] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const cliCommand = `npx atomsystem add ${block.id}`;

  useEffect(() => {
    if (!embed) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const data = event.data as { type?: unknown; theme?: unknown } | null;
      if (data?.type !== BLOCK_PREVIEW_THEME_MESSAGE) return;
      if (isSafePreviewTheme(data.theme)) applyThemeToDOM(data.theme);
    };
    window.addEventListener('message', onMessage);
    // Ask the parent for its current theme (it also pushes on every change).
    window.parent.postMessage({ type: BLOCK_PREVIEW_READY_MESSAGE, blockId: block.id }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, [embed, block.id]);

  useEffect(() => {
    if (!embed || !contentRef.current) return;
    const report = () => {
      const height = Math.ceil(contentRef.current?.getBoundingClientRect().height ?? 0);
      if (height > 0) {
        window.parent.postMessage(
          { type: BLOCK_PREVIEW_HEIGHT_MESSAGE, blockId: block.id, height },
          '*',
        );
      }
    };
    report();
    const observer = new ResizeObserver(report);
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [embed, block.id]);

  const copyCli = () => {
    navigator.clipboard.writeText(cliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`atom-u-bg-bg-primary atom-u-text-text-primary ${embed ? '' : 'atom-u-min-h-screen'}`}
    >
      <div ref={contentRef} className="atom-u-p-4 atom-u-sm-p-6">
        {renderBlockComponent(block.id, locale)}
      </div>

      {!embed && (
        <div className="atom-u-fixed atom-u-bottom-5 atom-u-right-5 atom-u-z-40 atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-p-1 atom-u-rounded-lg atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
          <Link
            href={`/blocks/${block.id}`}
            title={t('blocks.backToDocs')}
            aria-label={t('blocks.backToDocs')}
            className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-px-2-5 atom-u-py-1-5 atom-u-rounded atom-u-text-xs atom-u-font-medium atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-transition-colors"
          >
            <ArrowLeft className="atom-u-w-3-5 atom-u-h-3-5" />
            <span className="atom-u-hidden atom-u-sm-flex">{t('blocks.backToDocs')}</span>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onClick={toggleColorMode}
            title={colorMode === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
            aria-label={colorMode === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
            className="atom-u-p-1-5 atom-u-h-auto"
          >
            {colorMode === 'dark' ? (
              <Sun className="atom-u-w-3-5 atom-u-h-3-5" />
            ) : (
              <Moon className="atom-u-w-3-5 atom-u-h-3-5" />
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={copyCli}
            title={cliCommand}
            aria-label={cliCommand}
            className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-text-xs atom-u-font-mono"
          >
            {copiedCli ? (
              <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success" />
            ) : (
              <Terminal className="atom-u-w-3-5 atom-u-h-3-5" />
            )}
            <span className="atom-u-hidden atom-u-sm-flex">
              {copiedCli ? `✓ ${t('blocks.copied')}` : cliCommand}
            </span>
          </Button>
        </div>
      )}
    </main>
  );
}
