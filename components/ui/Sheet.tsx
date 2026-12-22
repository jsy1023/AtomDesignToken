'use client';

import React, { useId, useState } from 'react';
import { useDialogFocus } from './keyboardNav';
import { OverlayPortal } from './overlay';
import { Button } from './Button';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface SheetProps extends DataAttrs {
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
  /** Registered variant (manifest), same names as `variable`; variant wins when both are set. */
  variant?: 'bottom-action' | 'side-detail';
  /** Registered type (manifest): bottom-sheet (default), side-drawer
   * (right panel), floating-sheet (detached rounded panel). Placement
   * follows the type unless variant/variable already pick a side. */
  componentType?: 'bottom-sheet' | 'side-drawer' | 'floating-sheet';
  /** Backdrop click closes. Set false when the sheet holds unsaved
   * input that must not dismiss accidentally. Default true. */
  closeOnBackdrop?: boolean;
  /** Escape closes. Same opt-out as closeOnBackdrop. Default true. */
  closeOnEscape?: boolean;
  /** Show the header × button. Set false with closeOnBackdrop/
   * closeOnEscape when the sheet must use its own actions. Default true. */
  showCloseButton?: boolean;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
  children: React.ReactNode;
}

/**
 * Sheet — registered in tokens/manifest (bottom-action, side-detail) but
 * previously had no component file, so `atomsystem add sheet` failed.
 * Mobile-first: bottom sheet with safe-area padding.
 */
export const Sheet = React.forwardRef<HTMLDivElement, SheetProps>(function Sheet({ isOpen: isOpenProp, defaultIsOpen = false, onClose, onOpenChange, trigger, title, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy, variable, variant, componentType, closeOnBackdrop = true, closeOnEscape = true, showCloseButton = true, locale, className = '', children, ...rest }, forwardedRef) {
  const [panelRef, setPanelRef] = useState<HTMLDivElement | null>(null);
  const titleId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultIsOpen);
  const isOpen = isOpenProp ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (isOpenProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  };
  const close = () => setOpen(false);
  useDialogFocus(panelRef, isOpen, close, closeOnEscape);
  // The panel doubles as the focus-trap node, so the forwarded ref
  // merges into the same node instead of replacing the internal one.
  const setPanelNode = (el: HTMLDivElement | null) => {
    setPanelRef(el);
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };


  const effectiveVariant = variant ?? variable;
  const side = effectiveVariant === 'side-detail' || (effectiveVariant === undefined && componentType === 'side-drawer');
  return (
    <>
      {trigger !== undefined && (
        <Button aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      {isOpen && (
    <OverlayPortal>
    <div onClick={closeOnBackdrop ? close : undefined}
      className={`atom-sheet-overlay ${side ? 'atom-sheet-overlay-side' : 'atom-sheet-overlay-bottom'}`}>
      <div ref={setPanelNode} {...pickDataAttrs(rest)} role="dialog" aria-modal="true"
        aria-labelledby={title ? titleId : ariaLabelledBy}
        aria-label={title || ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).dialog)}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1} onClick={(e) => e.stopPropagation()}
        style={side ? undefined : { paddingBottom: 'calc(var(--atom-space-4) + env(safe-area-inset-bottom))' }}
        className={`atom-card atom-sheet atom-sheet-panel ${side ? 'atom-sheet-panel-side' : 'atom-sheet-panel-bottom'}${effectiveVariant ? ` atom-sheet--${effectiveVariant}` : ''}${componentType ? ` atom-sheet--${componentType}` : ''} ${className}`.trim()}>
        {!side && <div aria-hidden className="atom-sheet-handle" />}
        <div className="atom-sheet-header">
          {title ? <h3 id={titleId} className="atom-sheet-title">{title}</h3> : <span />}
          {showCloseButton && <Button variant="ghost" size="sm" onClick={close} aria-label={atomLabels(locale).close}><span aria-hidden="true">✕</span></Button>}
        </div>
        {children}
      </div>
    </div>
    </OverlayPortal>
      )}
    </>
  );
});
Sheet.displayName = 'Sheet';
