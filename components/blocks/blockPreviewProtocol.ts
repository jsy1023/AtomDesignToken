import type { ThemeConfig } from '@/lib/data/themeEditorDefaults';

/**
 * postMessage protocol between the /blocks showcase (parent) and the
 * isolated standalone preview iframe (/blocks/view/[id]?embed=1).
 *
 * The iframe runs with sandbox="allow-scripts" (opaque origin), so it
 * cannot read the parent's localStorage theme or touch the parent DOM.
 * The parent pushes its current theme config; the child reports its
 * content height so the frame can size itself without inner scrollbars.
 */
export const BLOCK_PREVIEW_THEME_MESSAGE = 'atom-block-preview-theme';
export const BLOCK_PREVIEW_READY_MESSAGE = 'atom-block-preview-ready';
export const BLOCK_PREVIEW_HEIGHT_MESSAGE = 'atom-block-preview-height';

export interface BlockPreviewThemeMessage {
  type: typeof BLOCK_PREVIEW_THEME_MESSAGE;
  theme: ThemeConfig;
}

export interface BlockPreviewHeightMessage {
  type: typeof BLOCK_PREVIEW_HEIGHT_MESSAGE;
  blockId: string;
  height: number;
}

const SAFE_THEME_VALUE = /^[#\w(),.\s%/-]+$/;

/** Only accept a theme whose values cannot break out of a CSS declaration. */
export function isSafePreviewTheme(value: unknown): value is ThemeConfig {
  if (!value || typeof value !== 'object') return false;
  const theme = value as Partial<ThemeConfig>;
  if (!theme.color || typeof theme.color !== 'object') return false;
  return Object.values(theme.color).every(
    (entry) => typeof entry === 'string' && SAFE_THEME_VALUE.test(entry),
  );
}
