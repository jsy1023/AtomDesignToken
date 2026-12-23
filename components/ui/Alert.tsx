'use client';

import React, { useState } from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, Bell, X } from 'lucide-react';
import { Button } from './Button';
import { atomLabels, type AtomLocale } from './labels';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

export type AlertType = 'soft' | 'outlined' | 'solid' | 'accent-border';
export type AlertVariant = 'info' | 'success' | 'warning' | 'destructive' | 'neutral';

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  componentType?: AlertType | (string & {});
  variant?: AlertVariant | (string & {});
  variable?: AlertVariant | (string & {});
  status?: ComponentInteractiveStatus;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onClose?: () => void;
  /** Show the × button. Default: shown when onClose is wired. true
   * without onClose self-dismisses; false hides it even with onClose. */
  showCloseButton?: boolean;
  /** Live region politeness. Defaults: warning/destructive=assertive, others=polite. */
  live?: 'polite' | 'assertive' | 'off';
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

const TONE_TOKEN_MAP: Record<string, { color: string; bgVar: string; borderVar: string; onColor: string }> = {
  info: {
    color: 'var(--atom-text-info-accent, var(--atom-color-info))',
    bgVar: 'var(--atom-color-info-subtle, var(--atom-info-light))',
    borderVar: 'var(--atom-color-info, var(--atom-info))',
    onColor: 'var(--atom-text-on-info)',
  },
  success: {
    color: 'var(--atom-text-success-accent, var(--atom-color-success))',
    bgVar: 'var(--atom-color-success-subtle, rgba(16, 185, 129, 0.08))',
    borderVar: 'var(--atom-color-success, #047857)',
    onColor: 'var(--atom-text-on-success)',
  },
  warning: {
    color: 'var(--atom-text-warning-accent, var(--atom-color-warning))',
    bgVar: 'var(--atom-color-warning-subtle, rgba(245, 158, 11, 0.08))',
    borderVar: 'var(--atom-color-warning, #b45309)',
    onColor: 'var(--atom-text-on-warning)',
  },
  destructive: {
    color: 'var(--atom-text-danger-accent, var(--atom-color-danger))',
    bgVar: 'var(--atom-color-danger-subtle, rgba(239, 68, 68, 0.08))',
    borderVar: 'var(--atom-color-destructive, var(--atom-color-danger, #e11d48))',
    onColor: 'var(--atom-text-on-danger)',
  },
  neutral: {
    color: 'var(--text-primary)',
    bgVar: 'var(--bg-secondary)',
    borderVar: 'var(--border-strong)',
    onColor: 'var(--bg-primary)',
  },
};

const DEFAULT_ICONS: Record<string, React.ReactNode> = {
  info: <Info className="atom-icon-4" />,
  success: <CheckCircle2 className="atom-icon-4" />,
  warning: <AlertTriangle className="atom-icon-4" />,
  destructive: <AlertCircle className="atom-icon-4" />,
  neutral: <Bell className="atom-icon-4" />,
};

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      componentType = 'soft',
      variant = 'info',
      variable,
      status = 'default',
      title,
      description,
      icon,
      action,
      onClose,
      showCloseButton,
      live,
      locale,
      children,
      className = '',
      style,
      ...props
    },
    ref
  ) => {
    const [dismissed, setDismissed] = useState(false);
    if (dismissed) return null;
    const rawTone = (variable || variant || 'info').toLowerCase();
    const activeTone = rawTone === 'danger' || rawTone === 'error' ? 'destructive' : rawTone;
    const toneMeta = TONE_TOKEN_MAP[activeTone] || TONE_TOKEN_MAP.info;
    const resolvedIcon = icon !== undefined ? icon : DEFAULT_ICONS[activeTone] || DEFAULT_ICONS.info;

    const typeKey = (componentType || 'soft').toLowerCase();
    const isSolid = typeKey.includes('solid');
    const isOutlined = typeKey.includes('outline');
    const isAccentBorder = typeKey.includes('accent');

    const computedTypeStyle: React.CSSProperties = isSolid
      ? {
          backgroundColor: toneMeta.color,
          borderColor: toneMeta.color,
          color: toneMeta.onColor,
        }
      : isOutlined
      ? {
          backgroundColor: 'var(--bg-primary)',
          borderColor: toneMeta.borderVar,
          color: 'var(--text-primary)',
        }
      : isAccentBorder
      ? {
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-subtle)',
          borderInlineStartWidth: '4px',
          borderInlineStartColor: toneMeta.borderVar,
          color: 'var(--text-primary)',
        }
      : {
          backgroundColor: `color-mix(in srgb, ${toneMeta.color} 10%, var(--bg-primary))`,
          borderColor: `color-mix(in srgb, ${toneMeta.color} 28%, transparent)`,
          color: 'var(--text-primary)',
        };

    const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';
    const liveMode = live ?? (activeTone === 'warning' || activeTone === 'destructive' ? 'assertive' : 'polite');
    const iconColor = isSolid ? toneMeta.onColor : toneMeta.color;

    return (
      <div
        ref={ref}
        role={liveMode === 'off' ? undefined : liveMode === 'assertive' ? 'alert' : 'status'}
        aria-live={liveMode === 'off' ? undefined : liveMode}
        aria-atomic="true"
        data-component="alert"
        data-type={componentType}
        data-variable={activeTone}
        data-status={status}
        className={`atom-alert atom-alert--${activeTone} atom-alert--type-${typeKey} ${statusClass} atom-alert-layout ${className}`.trim()}
        style={{
          ...computedTypeStyle,
          ...style,
        }}
        {...props}
      >
        <div className="atom-alert-main">
          {resolvedIcon && (
            <span className="atom-alert-icon" style={{ color: iconColor }} aria-hidden="true">
              {resolvedIcon}
            </span>
          )}
          <div className="atom-alert-text">
            {title && (
              <div className="atom-alert-title">
                {title}
              </div>
            )}
            {(description || children) && (
              <div className="atom-alert-body">
                {description || children}
              </div>
            )}
            {action && <div className="atom-alert-action">{action}</div>}
          </div>
        </div>

        {(showCloseButton ?? Boolean(onClose)) && (
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onClick={() => { setDismissed(true); onClose?.(); }}
            aria-label={atomLabels(locale).close}
            className="atom-alert-close"
          >
            <X className="atom-icon-3-5" />
          </Button>
        )}
      </div>
    );
  }
);

Alert.displayName = 'Alert';
