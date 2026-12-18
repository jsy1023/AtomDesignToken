'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { Button } from './Button';
import { OverlayPortal } from './overlay';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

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
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

/** Auto-dismiss delay for `duration`, or null when it must stay open. */
export function toastAutoDismissMs(duration?: number): number | null {
  return typeof duration === 'number' && Number.isFinite(duration) && duration > 0
    ? duration
    : null;
}

/**
 * Remaining auto-dismiss time after a run that started at `startedAt`
 * (null when the timer was paused, so nothing elapsed).
 */
export function toastRemainingMs(
  remaining: number,
  startedAt: number | null,
  now: number,
): number {
  if (startedAt === null) return remaining;
  return Math.max(0, remaining - (now - startedAt));
}

const defaultIcons: Record<ToastVariant, React.ReactNode> = {
  info: <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
  success: <CheckCircle2 className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-success-var-accent-primary atom-u-shrink-0" />,
  warning: <AlertTriangle className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-warning-b45309 atom-u-shrink-0" />,
  danger: <AlertCircle className="atom-u-w-5 atom-u-h-5 atom-u-text-atom-color-destructive-e11d48 atom-u-shrink-0" />,
  'action-undo': <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
  action: <Info className="atom-u-w-5 atom-u-h-5 atom-u-text-accent-primary atom-u-shrink-0" />,
};

export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(function Toast({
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
  locale,
  className = '',
  style,
  onMouseEnter: userOnMouseEnter,
  onMouseLeave: userOnMouseLeave,
  onFocus: userOnFocus,
  onBlur: userOnBlur,
  ...props
}, ref) {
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

  // Hovering (reading) or keyboard focus inside (tabbing to the action
  // or close button) pauses auto-dismiss with the remaining time kept,
  // so the toast never vanishes mid-interaction and drops focus to
  // <body>. Leaving/blurring out resumes from the remaining time.
  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const paused = hovered || focusedWithin;
  const remainingRef = useRef<number | null>(null);
  const durationRef = useRef(duration);
  if (durationRef.current !== duration) {
    durationRef.current = duration;
    remainingRef.current = null;
  }

  useEffect(() => {
    const ms = toastAutoDismissMs(duration);
    if (!visible || ms === null) {
      remainingRef.current = null;
      return;
    }
    if (remainingRef.current === null) remainingRef.current = ms;
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => {
      remainingRef.current = null;
      setVisible(false);
      onCloseRef.current?.();
    }, remainingRef.current);
    return () => {
      clearTimeout(timer);
      remainingRef.current = toastRemainingMs(
        remainingRef.current ?? ms,
        startedAt,
        Date.now(),
      );
    };
  }, [visible, duration, paused]);

  if (!visible) return null;

  const resolvedVariant = variant === 'action' ? 'action-undo' : variant;
  const resolvedIcon = icon !== undefined ? icon : defaultIcons[resolvedVariant] || defaultIcons.info;
  const liveMode = live ?? (resolvedVariant === 'danger' || resolvedVariant === 'warning' ? 'assertive' : 'polite');
  const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';

  const content = (
    <div
      ref={ref}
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
      onMouseEnter={(event) => {
        setHovered(true);
        userOnMouseEnter?.(event);
      }}
      onMouseLeave={(event) => {
        setHovered(false);
        userOnMouseLeave?.(event);
      }}
      onFocus={(event) => {
        setFocusedWithin(true);
        userOnFocus?.(event);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusedWithin(false);
        }
        userOnBlur?.(event);
      }}
    >
      {resolvedIcon && <div className="atom-u-mt-0-5" aria-hidden="true">{resolvedIcon}</div>}

      <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-pe-1">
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
        <div className="atom-u-shrink-0 atom-u-ps-1">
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

      {showCloseButton && (
        <div className="atom-u-shrink-0 atom-u-me-1 atom-u-mt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setVisible(false);
              onClose?.();
            }}
            aria-label={atomLabels(locale).notificationClose}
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
});

Toast.displayName = 'Toast';

/**
 * Imperative toast API: call toast(...) from anywhere (event handlers,
 * fetch callbacks) and mount <Toaster /> once near the app root.
 * The declarative <Toast> above stays fully supported.
 */
export interface ToastOptions {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: ToastVariant;
  /** Auto-dismiss delay in ms. Default 4000; 0 keeps it until dismissed. */
  duration?: number;
  action?: ToastAction;
}

export interface QueuedToast extends ToastOptions {
  id: number;
}

let nextToastId = 1;
let toastQueue: QueuedToast[] = [];
const toastListeners = new Set<() => void>();

function emitToasts() {
  for (const listener of toastListeners) listener();
}

export function subscribeToasts(listener: () => void): () => void {
  toastListeners.add(listener);
  return () => { toastListeners.delete(listener); };
}

export function getToastSnapshot(): QueuedToast[] {
  return toastQueue;
}

export function dismissToast(id: number): void {
  const next = toastQueue.filter((item) => item.id !== id);
  if (next.length === toastQueue.length) return;
  toastQueue = next;
  emitToasts();
}

function pushToast(options: ToastOptions): number {
  const id = nextToastId++;
  toastQueue = [...toastQueue, { duration: 4000, ...options, id }];
  emitToasts();
  return id;
}

type ToastInput = string | ToastOptions;

function normalizeToastInput(input: ToastInput, variant?: ToastVariant): ToastOptions {
  const options = typeof input === 'string' ? { title: input } : input;
  return variant ? { ...options, variant } : options;
}

export const toast = Object.assign(
  (input: ToastInput): number => pushToast(normalizeToastInput(input)),
  {
    info: (input: ToastInput): number => pushToast(normalizeToastInput(input, 'info')),
    success: (input: ToastInput): number => pushToast(normalizeToastInput(input, 'success')),
    warning: (input: ToastInput): number => pushToast(normalizeToastInput(input, 'warning')),
    danger: (input: ToastInput): number => pushToast(normalizeToastInput(input, 'danger')),
    dismiss: dismissToast,
  },
);

export type ToasterPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface ToasterProps extends DataAttrs {
  position?: ToasterPosition;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;

  /** How many toasts show at once; the rest wait in queue. Default 5. */
  maxVisible?: number;
  className?: string;
}

/**
 * Renders the imperative toast queue in a portal region above dialogs
 * (z-index in .atom-toaster). Queued toasts beyond maxVisible render
 * as earlier ones dismiss, so their auto-dismiss timers start when
 * they actually become visible.
 */
export const Toaster = React.forwardRef<HTMLDivElement, ToasterProps>(function Toaster({
  position = 'bottom-right',
  locale,
  maxVisible = 5,
  className = '',
  ...rest
}, ref) {
  const items = useSyncExternalStore(subscribeToasts, getToastSnapshot, getToastSnapshot);
  const visible = items.slice(0, Math.max(1, maxVisible));
  if (visible.length === 0) return null;
  return (
    <OverlayPortal>
      <div ref={ref} {...pickDataAttrs(rest)} className={`atom-toaster atom-toaster--${position} ${className}`.trim()}>
        {visible.map((item) => (
          <Toast
            key={item.id}
            variant={item.variant}
            title={item.title}
            description={item.description}
            duration={item.duration}
            action={item.action}
            locale={locale}
            onClose={() => dismissToast(item.id)}
          />
        ))}
      </div>
    </OverlayPortal>
  );
});

Toaster.displayName = 'Toaster';
