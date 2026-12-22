import React from 'react';
import { safeLinkRel } from './linkAttrs';
import { atomLabels, type AtomLocale } from './labels';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'destructive' | 'neutral' | (string & {});
  variable?: 'primary' | 'success' | 'warning' | 'destructive' | 'neutral' | (string & {});
  status?: ComponentInteractiveStatus;
  componentType?: string; // Type: e.g. 'error-status', 'pending-status', 'success-status', 'info-tag'
  /** Tag/topic chip navigation (topic badge → filtered list): renders an
   * <a> with badge styling instead of a span, so middle-click,
   * open-in-new-tab and copy-link work and assistive tech announces a
   * link. Disabled links drop href and leave the tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external pages). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Download the linked file instead of navigating; a string sets the saved filename. Requires href. */
  download?: boolean | string;
  /** Inert badge: no navigation, aria-disabled for assistive tech. */
  disabled?: boolean;
  /** Removable chip (filter chip, selected tag): renders a × remove
   * button after the label. With href the button sits beside the anchor
   * inside a badge-styled wrapper — a button nested in a link is invalid
   * HTML and unreachable for assistive tech. */
  onRemove?: () => void;
  /** Remove-button aria-label override. Defaults to "{label} 제거" in the
   * badge locale when children is a plain string. */
  removeLabel?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const Badge = React.forwardRef<HTMLSpanElement | HTMLAnchorElement, BadgeProps>(
  ({ variant = 'neutral', variable, status = 'default', componentType, href, target, rel, download, disabled = false, onRemove, removeLabel, locale, className = '', children, onClick, onKeyDown, role, tabIndex, ...props }, ref) => {
    const activeVariable = variable || variant;
    const inert = disabled || status === 'disabled';
    const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';
    const badgeClassName = `atom-badge atom-badge-${variant} atom-badge--${activeVariable}${componentType ? ` atom-badge--${componentType}` : ''} ${statusClass} ${className}`;
    const removeButton = onRemove ? (
      <button
        type="button"
        className="atom-badge-remove"
        aria-label={removeLabel ?? atomLabels(locale).removeChip(typeof children === 'string' ? children : '')}
        disabled={inert || undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (!inert) onRemove();
        }}
      >
        <span aria-hidden="true">×</span>
      </button>
    ) : null;
    if (href !== undefined) {
      const anchor = (
        <a
          ref={onRemove ? undefined : (ref as React.Ref<HTMLAnchorElement>)}
          href={inert ? undefined : href}
          target={inert ? undefined : target}
          rel={inert ? undefined : safeLinkRel(target, rel)}
          download={inert ? undefined : download}
          data-component={onRemove ? undefined : 'badge'}
          data-variable={onRemove ? undefined : activeVariable}
          data-status={onRemove ? undefined : status}
          data-type={onRemove ? undefined : componentType}
          className={onRemove ? 'atom-badge-link' : badgeClassName}
          tabIndex={inert ? -1 : tabIndex}
          aria-disabled={inert || undefined}
          onClick={inert ? (e) => e.preventDefault() : (onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined)}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
          {target === '_blank' && !inert && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
      if (!onRemove) return anchor;
      return (
        <span
          ref={ref as React.Ref<HTMLSpanElement>}
          data-component="badge"
          data-variable={activeVariable}
          data-status={status}
          data-type={componentType}
          className={badgeClassName}
        >
          {anchor}
          {removeButton}
        </span>
      );
    }
    // An onClick badge without href is a button for keyboard/AT users,
    // not a mouse-only span (same contract as Card/NavbarBrand). The
    // nested remove button keeps its own keys: only keydowns on the
    // badge itself activate it.
    const activatable = !!onClick && !inert;
    return (
      <span
        ref={ref as React.Ref<HTMLSpanElement>}
        data-component="badge"
        data-variable={activeVariable}
        data-status={status}
        data-type={componentType}
        className={badgeClassName}
        role={role ?? (activatable ? 'button' : undefined)}
        tabIndex={tabIndex ?? (activatable ? 0 : undefined)}
        aria-disabled={disabled || undefined}
        onClick={disabled ? undefined : onClick}
        onKeyDown={
          activatable
            ? (e) => {
                onKeyDown?.(e);
                if (e.defaultPrevented || e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }
            : onKeyDown
        }
        {...props}
      >
        {children}
        {removeButton}
      </span>
    );
  }
);
Badge.displayName = 'Badge';
