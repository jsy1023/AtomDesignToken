'use client';

import React, { useId, useRef } from 'react';
import { useDialogFocus } from './keyboardNav';
import { Button } from './Button';

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  /** Accessible name when no title is shown. */
  'aria-label'?: string;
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
export const Sheet: React.FC<SheetProps> = ({ isOpen, onClose, title, 'aria-label': ariaLabel, variable = 'bottom-action', className = '', children }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(panelRef, isOpen, onClose);

  if (!isOpen) return null;
  const side = variable === 'side-detail';
  return (
    <div onClick={onClose}
      className={`atom-sheet-overlay ${side ? 'atom-sheet-overlay-side' : 'atom-sheet-overlay-bottom'}`}>
      <div ref={panelRef} role="dialog" aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : (ariaLabel ?? '다이얼로그')}
        tabIndex={-1} onClick={(e) => e.stopPropagation()}
        style={side ? undefined : { paddingBottom: 'calc(var(--atom-space-4) + env(safe-area-inset-bottom))' }}
        className={`atom-card atom-sheet-panel ${side ? 'atom-sheet-panel-side' : 'atom-sheet-panel-bottom'} ${className}`.trim()}>
        {!side && <div aria-hidden className="atom-sheet-handle" />}
        <div className="atom-sheet-header">
          {title ? <h3 id={titleId} className="atom-sheet-title">{title}</h3> : <span />}
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="닫기">✕</Button>
        </div>
        {children}
      </div>
    </div>
  );
};
Sheet.displayName = 'Sheet';
