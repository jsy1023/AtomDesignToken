import React, { useEffect } from 'react';
import { Button } from './Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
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
  size = 'md',
  className = '',
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="atom-modal-overlay"
      onClick={onClose}
    >
      <div
        className={`atom-card atom-modal-panel ${MODAL_SIZE_MAP[size]} ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="atom-modal-header">
            <h3 className="atom-modal-title">{title}</h3>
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
        )}
        <div className="atom-modal-body">{children}</div>
      </div>
    </div>
  );
};
