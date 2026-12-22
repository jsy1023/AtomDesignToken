'use client';
import React, { useId, useState } from 'react';
import { Button } from './Button';
import { useDialogFocus } from './keyboardNav';
import { OverlayPortal } from './overlay';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface ModalProps extends DataAttrs {
  /** Controlled open state. Omit for uncontrolled mode (see trigger/defaultIsOpen). */
  isOpen?: boolean;
  /** Initial open state in uncontrolled mode. */
  defaultIsOpen?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  /** Label for a built-in button that opens the dialog. Without it (and
   * without controlled isOpen) a generated screen could never open it. */
  trigger?: React.ReactNode;
  title?: string;
  /** Accessible name when no title is shown. */
  'aria-label'?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Backdrop click closes. Set false for destructive confirmations or
   * unsaved-input forms that must not dismiss accidentally. Default true. */
  closeOnBackdrop?: boolean;
  /** Escape closes. Same opt-out as closeOnBackdrop. Default true. */
  closeOnEscape?: boolean;
  /** Show the header × button. Set false with closeOnBackdrop/
   * closeOnEscape for confirmations that must use their own actions. Default true. */
  showCloseButton?: boolean;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
  children: React.ReactNode;
}

const MODAL_SIZE_MAP: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'atom-modal-sm',
  md: 'atom-modal-md',
  lg: 'atom-modal-lg',
  xl: 'atom-modal-xl',
  '2xl': 'atom-modal-2xl',
};

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(function Modal({
  isOpen: isOpenProp,
  defaultIsOpen = false,
  onClose,
  onOpenChange,
  trigger,
  title,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  locale,
  className = '',
  children,
  ...rest
}, forwardedRef) {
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


  return (
    <>
      {trigger !== undefined && (
        <Button aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      {isOpen && (
    <OverlayPortal>
    <div
      className="atom-modal-overlay"
      onClick={closeOnBackdrop ? close : undefined}
    >
      <div
        ref={setPanelNode}
        {...pickDataAttrs(rest)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : ariaLabelledBy}
        aria-label={title || ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).dialog)}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
        className={`atom-card atom-modal-panel ${MODAL_SIZE_MAP[size]} ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="atom-modal-header">
          {title ? <h3 id={titleId} className="atom-modal-title">{title}</h3> : <span />}
          {showCloseButton && (
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={close}
              aria-label={atomLabels(locale).close}
              className="atom-modal-close"
            >
              <span aria-hidden="true">✕</span>
            </Button>
          )}
        </div>
        <div className="atom-modal-body">{children}</div>
      </div>
    </div>
    </OverlayPortal>
      )}
    </>
  );
});
Modal.displayName = 'Modal';
