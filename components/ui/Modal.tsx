'use client';
import React, { useId, useRef } from 'react';
import { Button } from './Button';
import { useDialogFocus } from './keyboardNav';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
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
  isOpen,
  onClose,
  title,
  'aria-label': ariaLabel,
  size = 'md',
  className = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(panelRef, isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="atom-modal-overlay"
      onClick={onClose}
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
            onClick={onClose}
            aria-label="닫기"
            className="atom-modal-close"
          >
            ✕
          </Button>
        </div>
        <div className="atom-modal-body">{children}</div>
      </div>
    </div>
  );
};
