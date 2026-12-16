'use client';

import React, { useEffect, useRef } from 'react';
import { FOCUSABLE_SELECTOR, trapTabIndex } from './keyboardNav';
import { Button } from './Button';

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  /** bottom-action: mobile bottom sheet (default). side-detail: right side panel. */
  variable?: 'bottom-action' | 'side-detail' | (string & {});
  className?: string;
  children: React.ReactNode;
}

/**
 * Sheet — registered in tokens/manifest (bottom-action, side-detail) but
 * previously had no component file, so `atomsystem add sheet` failed.
 * Mobile-first: bottom sheet with safe-area padding.
 */
export const Sheet: React.FC<SheetProps> = ({ isOpen, onClose, title, variable = 'bottom-action', className = '', children }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    // Initial focus: first focusable element, else the panel itself.
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (first ?? panel)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = trapTabIndex(e.shiftKey, current, items.length);
      if (next !== null) { e.preventDefault(); items[next].focus(); }
      else if (items.length === 0) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const side = variable === 'side-detail';
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose}
      className={`fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm ${side ? 'justify-end' : 'items-end justify-center'}`}>
      <div ref={panelRef} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        style={side ? undefined : { paddingBottom: 'calc(var(--atom-space-4) + env(safe-area-inset-bottom))' }}
        className={`atom-card w-full bg-[var(--atom-bg-surface)] shadow-2xl flex flex-col gap-[var(--atom-space-3)] p-[var(--atom-space-4)] ${
          side
            ? 'max-w-sm h-full rounded-l-[var(--atom-radius-lg)]'
            : 'max-w-lg max-h-[90dvh] rounded-t-[var(--atom-radius-2xl)]'
        } ${className}`.trim()}>
        {!side && <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-[var(--atom-border-strong)]" />}
        {title && (
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[var(--atom-text-primary)]">{title}</h3>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="닫기">✕</Button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
Sheet.displayName = 'Sheet';
