'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { Button } from './Button';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

// 'action-undo' is the registered (manifest/CSS) name; 'action' stays as a
// legacy alias so existing callers keep compiling and render the same style.
export type ToastVariant = 'info' | 'success' | 'warning' | 'danger' | 'action-undo' | 'action';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: ToastVariant;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: ToastAction | React.ReactNode;
  onClose?: () => void;
  showCloseButton?: boolean;
  duration?: number;
  isOpen?: boolean;
  inline?: boolean;
  componentType?: string;
  value?: string;
  status?: ComponentInteractiveStatus;
  /** Live region politeness. Defaults: danger/warning=assertive, others=polite. */
  live?: 'polite' | 'assertive' | 'off';
}

/** Auto-dismiss delay for `duration`, or null when it must stay open. */
export function toastAutoDismissMs(duration?: number): number | null {
  return typeof duration === 'number' && Number.isFinite(duration) && duration > 0
    ? duration
    : null;
}

const defaultIcons: Record<ToastVariant, React.ReactNode> = {
  info: <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
  success: <CheckCircle2 className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-success-var-accent-primary atom-u-shrink-0" />,
  warning: <AlertTriangle className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-warning-b45309 atom-u-shrink-0" />,
  danger: <AlertCircle className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-destructive-e11d48 atom-u-shrink-0" />,
  'action-undo': <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
  action: <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
};

export const Toast: React.FC<ToastProps> = ({
  variant = 'info',
  title,
  description,
  children,
  icon,
  action,
  onClose,
  showCloseButton = true,
  duration = 0,
  isOpen = true,
  inline = false,
  componentType,
  value,
  status = 'default',
  live,
  className = '',
  style,
  ...props
}) => {
  const [visible, setVisible] = useState(isOpen);

  useEffect(() => {
    setVisible(isOpen);
  }, [isOpen]);

  // Latest onClose via ref: an inline arrow gets a new identity on every
  // parent render, and depending on it restarted the timer each time —
  // under frequent re-renders the toast never dismissed. Dismissal also
  // must not require onClose: duration alone is the documented contract.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const ms = toastAutoDismissMs(duration);
    if (!visible || ms === null) return;
    const timer = setTimeout(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, ms);
    return () => clearTimeout(timer);
  }, [visible, duration]);

  if (!visible) return null;

  const resolvedVariant = variant === 'action' ? 'action-undo' : variant;
  const resolvedIcon = icon !== undefined ? icon : defaultIcons[resolvedVariant] || defaultIcons.info;
  const liveMode = live ?? (resolvedVariant === 'danger' || resolvedVariant === 'warning' ? 'assertive' : 'polite');
  const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';

  const content = (
    <div
      role={liveMode === 'off' ? undefined : liveMode === 'assertive' ? 'alert' : 'status'}
      aria-live={liveMode === 'off' ? undefined : liveMode}
      aria-atomic="true"
      data-component="toast"
      data-variant={resolvedVariant}
      data-status={status}
      data-type={componentType}
      data-value={value || resolvedVariant}
      className={`atom-toast atom-toast--${resolvedVariant} ${statusClass} atom-u-flex atom-u-items-start atom-u-gap-3 atom-u-p-4 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-text-text-primary atom-u-transition-all atom-u-duration-200 atom-u-select-none ${className}`}
      style={style}
      {...props}
    >
      {resolvedIcon && <div className="atom-u-mt-0-5" aria-hidden="true">{resolvedIcon}</div>}

      <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-pr-1">
        {title && (
          <div className="atom-u-font-semibold atom-u-text-sm atom-u-leading-tight atom-u-text-inherit">
            {title}
          </div>
        )}
        {(description || children) && (
          <div className={`atom-u-text-xs atom-u-text-inherit atom-u-opacity-85 atom-u-leading-relaxed ${title ? 'atom-u-mt-1' : ''}`}>
            {description || children}
          </div>
        )}
      </div>

      {action && (
        <div className="atom-u-shrink-0 atom-u-pl-1">
          {React.isValidElement(action) ? (
            action
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={(action as ToastAction).onClick}
              className="atom-u-text-xs atom-u-font-medium atom-u-px-2 atom-u-py-1 atom-u-h-auto"
            >
              {(action as ToastAction).label}
            </Button>
          )}
        </div>
      )}

      {showCloseButton && onClose && (
        <div className="atom-u-shrink-0 atom-u-mr-1 atom-u-mt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setVisible(false);
              onClose();
            }}
            aria-label="알림 닫기"
            className="atom-u-p-1 atom-u-h-auto atom-u-w-auto atom-u-text-inherit atom-u-opacity-70 atom-u-hover-opacity-100"
          >
            <X className="atom-u-w-4 atom-u-h-4" />
          </Button>
        </div>
      )}
    </div>
  );

  if (inline) {
    return <div className="atom-u-w-full">{content}</div>;
  }

  return content;
};

Toast.displayName = 'Toast';
