'use client';

import React, { useId, useRef, useState } from 'react';
import { useDialogFocus } from './keyboardNav';
import { Button } from './Button';

export interface SheetProps {
  /** Controlled open state. Omit for uncontrolled mode (see trigger/defaultIsOpen). */
  isOpen?: boolean;
  defaultIsOpen?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  /** Label for a built-in button that opens the sheet. */
  trigger?: React.ReactNode;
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
export const Sheet: React.FC<SheetProps> = ({ isOpen: isOpenProp, defaultIsOpen = false, onClose, onOpenChange, trigger, title, 'aria-label': ariaLabel, variable = 'bottom-action', className = '', children }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultIsOpen);
  const isOpen = isOpenProp ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (isOpenProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  };
  const close = () => setOpen(false);
  useDialogFocus(panelRef, isOpen, close);

  const side = variable === 'side-detail';
  return (
    <>
      {trigger !== undefined && (
        <Button aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      {isOpen && (
    <div onClick={close}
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
          <Button variant="ghost" size="sm" onClick={close} aria-label="닫기">✕</Button>
        </div>
        {children}
      </div>
    </div>
      )}
    </>
  );
};
Sheet.displayName = 'Sheet';
