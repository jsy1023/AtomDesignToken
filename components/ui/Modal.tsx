'use client';
import React, { useId, useRef, useState } from 'react';
import { Button } from './Button';
import { useDialogFocus } from './keyboardNav';

export interface ModalProps {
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

export const Modal: React.FC<ModalProps> = ({
  isOpen: isOpenProp,
  defaultIsOpen = false,
  onClose,
  onOpenChange,
  trigger,
  title,
  'aria-label': ariaLabel,
  size = 'md',
  className = '',
  children,
}) => {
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

  return (
    <>
      {trigger !== undefined && (
        <Button aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      {isOpen && (
    <div
      className="atom-modal-overlay"
      onClick={close}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : (ariaLabel ?? '다이얼로그')}
        tabIndex={-1}
        className={`atom-card atom-modal-panel ${MODAL_SIZE_MAP[size]} ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="atom-modal-header">
          {title ? <h3 id={titleId} className="atom-modal-title">{title}</h3> : <span />}
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onClick={close}
            aria-label="닫기"
            className="atom-modal-close"
          >
            ✕
          </Button>
        </div>
        <div className="atom-modal-body">{children}</div>
      </div>
    </div>
      )}
    </>
  );
};
