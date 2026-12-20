'use client';

import React, { useId, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { useDialogFocus } from './keyboardNav';
import { OverlayPortal } from './overlay';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export type OffcanvasPlacement = 'left' | 'right' | 'top' | 'bottom';
export type OffcanvasSize = 'sm' | 'md' | 'lg' | 'full';
/** Registered variants (manifest): each implies a placement unless `placement` is set explicitly. */
export type OffcanvasVariant = 'right-drawer' | 'left-nav' | 'bottom-sheet' | 'settings-panel';

export interface OffcanvasProps extends DataAttrs {
  /** Controlled open state. Omit for uncontrolled mode (see trigger/defaultIsOpen). */
  isOpen?: boolean;
  defaultIsOpen?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  /** Label for a built-in button that opens the drawer (overlay mode). */
  trigger?: React.ReactNode;
  title?: React.ReactNode;
  description?: string;
  /** Accessible name when no title is shown. */
  'aria-label'?: string;
  placement?: OffcanvasPlacement;
  /** Registered variant (manifest): right-drawer/settings-panel slide from the right, left-nav from the left, bottom-sheet from the bottom. */
  variant?: OffcanvasVariant;
  size?: OffcanvasSize;
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  backdropClassName?: string;
  inline?: boolean; // For Studio stage or documentation preview embedding
  componentType?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  value?: string;
  style?: React.CSSProperties;
}

export const Offcanvas = React.forwardRef<HTMLDivElement, OffcanvasProps>(function Offcanvas({
  isOpen: isOpenProp,
  defaultIsOpen = false,
  onClose,
  onOpenChange,
  trigger,
  title,
  description,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  placement: placementProp,
  variant,
  size = 'md',
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  footer,
  className = '',
  backdropClassName = '',
  inline = false,
  componentType,
  locale,
  value,
  style,
  ...rest
}, forwardedRef) {
  const [panelRef, setPanelRef] = useState<HTMLDivElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultIsOpen);
  const isOpen = isOpenProp ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (isOpenProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  };
  const close = () => setOpen(false);
  const placement: OffcanvasPlacement = placementProp
    ?? (variant === 'left-nav' ? 'left' : variant === 'bottom-sheet' ? 'bottom' : 'right');
  // Inline previews are not modal: no focus trap, scroll lock, or Escape.
  useDialogFocus(panelRef, isOpen && !inline, close, closeOnEscape);
  // The panel doubles as the focus-trap node, so the forwarded ref
  // merges into the same node instead of replacing the internal one.
  const setPanelNode = (el: HTMLDivElement | null) => {
    setPanelRef(el);
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };


  // Size mappings based on placement
  const sizeClasses: Record<OffcanvasPlacement, Record<OffcanvasSize, string>> = {
    right: {
      sm: 'atom-u-w-72 atom-u-max-w-85vw',
      md: 'atom-u-w-96 atom-u-max-w-90vw',
      lg: 'atom-u-w-480px atom-u-max-w-95vw',
      full: 'atom-u-w-full',
    },
    left: {
      sm: 'atom-u-w-72 atom-u-max-w-85vw',
      md: 'atom-u-w-96 atom-u-max-w-90vw',
      lg: 'atom-u-w-480px atom-u-max-w-95vw',
      full: 'atom-u-w-full',
    },
    top: {
      sm: 'atom-u-h-48 atom-u-max-h-70vh',
      md: 'atom-u-h-72 atom-u-max-h-80vh',
      lg: 'atom-u-h-96 atom-u-max-h-90vh',
      full: 'atom-u-h-full',
    },
    bottom: {
      sm: 'atom-u-h-48 atom-u-max-h-70vh',
      md: 'atom-u-h-72 atom-u-max-h-80vh',
      lg: 'atom-u-h-96 atom-u-max-h-90vh',
      full: 'atom-u-h-full',
    },
  };

  // Placement position classes
  const placementClasses: Record<OffcanvasPlacement, string> = {
    right: 'atom-u-inset-y-0 atom-u-right-0 atom-u-border-l atom-u-animate-in atom-u-slide-in-from-right atom-u-duration-250',
    left: 'atom-u-inset-y-0 atom-u-left-0 atom-u-border-r atom-u-animate-in atom-u-slide-in-from-left atom-u-duration-250',
    top: 'atom-u-inset-x-0 atom-u-top-0 atom-u-border-b atom-u-animate-in atom-u-slide-in-from-top atom-u-duration-250',
    bottom: 'atom-u-inset-x-0 atom-u-bottom-0 atom-u-border-t atom-u-animate-in atom-u-slide-in-from-bottom atom-u-duration-250',
  };

  // 1. Inline Mode: Render framed interactive mockup inside stage/doc container
  if (inline) {
    return (
      <div
        ref={forwardedRef}
        {...pickDataAttrs(rest)}
        className={`atom-offcanvas${variant ? ` atom-offcanvas--${variant}` : ''} atom-u-w-full atom-u-max-w-md atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden atom-u-flex atom-u-flex-col atom-u-transition-all ${className}`}
        style={style}
        data-component="offcanvas"
        data-type={componentType}
        data-value={value}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="atom-u-p-4 atom-u-border-b atom-u-border-border-subtle atom-u-flex atom-u-items-start atom-u-justify-between atom-u-gap-3 atom-u-bg-bg-secondary-30">
            <div className="atom-u-min-w-0 atom-u-flex-1">
              {title && (
                <h3 className="atom-u-font-bold atom-u-text-sm atom-u-text-text-primary atom-u-truncate">
                  {title}
                </h3>
              )}
              {description && (
                <p className="atom-u-text-xs atom-u-text-text-secondary atom-u-mt-0-5 atom-u-leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                onClick={close}
                className="atom-u-p-1 atom-u-h-auto atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-shrink-0"
                aria-label={atomLabels(locale).close}
              >
                <X className="atom-u-w-4 atom-u-h-4" />
              </Button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="atom-u-p-4 atom-u-flex-1 atom-u-overflow-y-auto atom-u-text-xs atom-u-text-text-secondary atom-u-space-y-3">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="atom-u-p-3-5 atom-u-border-t atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-flex atom-u-items-center atom-u-justify-end atom-u-gap-2">
            {footer}
          </div>
        )}
      </div>
    );
  }

  // 2. Overlay / Modal Portal Mode
  return (
    <>
      {trigger !== undefined && (
        <Button aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      {isOpen && (
    <OverlayPortal>
    <div className="atom-u-fixed atom-u-inset-0 atom-u-z-50 atom-u-flex atom-u-overflow-hidden">
      {/* Backdrop */}
      <div
        className={`atom-u-fixed atom-u-inset-0 atom-u-bg-black-40 atom-u-backdrop-blur-xs atom-u-transition-opacity atom-u-animate-in atom-u-fade-in atom-u-duration-200 ${backdropClassName}`}
        onClick={closeOnBackdrop ? close : undefined}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div
        ref={setPanelNode}
        {...pickDataAttrs(rest)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : ariaLabelledBy}
        aria-label={title || ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).dialog)}
        aria-describedby={[ariaDescribedBy, description ? descriptionId : undefined].filter(Boolean).join(' ') || undefined}
        tabIndex={-1}
        className={`atom-offcanvas atom-offcanvas-panel${variant ? ` atom-offcanvas--${variant}` : ''} atom-u-fixed atom-u-z-50 atom-u-flex atom-u-flex-col atom-u-bg-bg-primary atom-u-border-border-subtle atom-u-overflow-hidden ${placementClasses[placement]} ${sizeClasses[placement][size]} ${className}`}
        style={style}
        data-component="offcanvas"
        data-type={componentType}
        data-value={value}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="atom-u-p-4 atom-u-sm-p-5 atom-u-border-b atom-u-border-border-subtle atom-u-flex atom-u-items-start atom-u-justify-between atom-u-gap-3 atom-u-shrink-0">
            <div className="atom-u-min-w-0 atom-u-flex-1">
              {title && (
                <h3 id={titleId} className="atom-u-font-bold atom-u-text-sm atom-u-sm-text-base atom-u-text-text-primary atom-u-tracking-tight">
                  {title}
                </h3>
              )}
              {description && (
                <p id={descriptionId} className="atom-u-text-xs atom-u-text-text-secondary atom-u-mt-1 atom-u-leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                onClick={close}
                className="atom-u-p-1-5 atom-u-h-auto atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-shrink-0 atom-u-rounded-radius-sm"
                aria-label={atomLabels(locale).close}
              >
                <X className="atom-u-w-4 atom-u-h-4" />
              </Button>
            )}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="atom-u-flex-1 atom-u-overflow-y-auto atom-u-p-4 atom-u-sm-p-5 atom-u-space-y-4 atom-u-text-xs atom-u-sm-text-sm atom-u-text-text-secondary">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="atom-u-p-4 atom-u-border-t atom-u-border-border-subtle atom-u-bg-bg-secondary-30 atom-u-flex atom-u-items-center atom-u-justify-end atom-u-gap-2 atom-u-shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
    </OverlayPortal>
      )}
    </>
  );
});
Offcanvas.displayName = 'Offcanvas';

// Compound Components for Modular Layouts
export const OffcanvasHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`atom-u-p-4 atom-u-border-b atom-u-border-border-subtle atom-u-flex atom-u-items-center atom-u-justify-between ${className}`} {...props}>
    {children}
  </div>
));
OffcanvasHeader.displayName = 'OffcanvasHeader';

export const OffcanvasBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`atom-u-flex-1 atom-u-overflow-y-auto atom-u-p-4 ${className}`} {...props}>
    {children}
  </div>
));
OffcanvasBody.displayName = 'OffcanvasBody';

export const OffcanvasFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div ref={ref} className={`atom-u-p-4 atom-u-border-t atom-u-border-border-subtle atom-u-bg-bg-secondary-30 atom-u-flex atom-u-items-center atom-u-justify-end atom-u-gap-2 ${className}`} {...props}>
    {children}
  </div>
));
OffcanvasFooter.displayName = 'OffcanvasFooter';
