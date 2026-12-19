'use client';

import React from 'react';
import { Button } from './Button';
import { nextNavIndex } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface BottomNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Unavailable tab (e.g. coming soon): rendered disabled, skipped by
      keyboard navigation, and never the uncontrolled default active. */
  disabled?: boolean;
  /** Real navigation target: renders a link instead of a button, so the
      tab can be middle-clicked, link-copied, and crawled. A disabled
      link drops its href and leaves the tab order. */
  href?: string;
  /** Unread/count pill next to the label (알림 3, 장바구니 2, NEW).
      0 and '' render nothing, so a live count can be passed as-is.
      NavLink/Sidebar items already carry a badge; the mobile tab bar
      was the one navigation surface that could not show a count. */
  badge?: string | number;
  /** Accessible name override when the badge is not a notification
      count (e.g. a cart: "장바구니, 담긴 상품 2개"). Defaults to
      "<label>, 새 알림 N개" for numeric badges. */
  badgeLabel?: string;
}

export type BottomNavVariant = 'default' | 'pills' | 'segmented' | 'tabs';

export interface BottomNavProps extends DataAttrs {
  items: BottomNavItem[];
  /** Controlled active id. Omit for uncontrolled use (taps update internal state). */
  value?: string;
  /** Active id shown first when uncontrolled; defaults to the first item. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Registered variants (atom.manifest.json tokenBindings). */
  variant?: BottomNavVariant;
  /** Accessible name for the nav landmark. Defaults to the locale label. */
  'aria-label'?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

/** Token bindings per registered variant, mirroring atom.manifest.json. */
const VARIANT_TOKENS: Record<BottomNavVariant, {
  activeBackground: string;
  activeText: string;
  borderRadius: string;
  paddingX: string;
  paddingY: string;
  textColor: string;
}> = {
  pills: {
    activeBackground: 'var(--atom-color-primary)',
    activeText: 'var(--atom-bg-primary)',
    borderRadius: 'var(--atom-radius-full)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  segmented: {
    activeBackground: 'var(--atom-color-primary)',
    activeText: 'var(--atom-bg-primary)',
    borderRadius: 'var(--atom-radius-sm)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  default: {
    activeBackground: 'var(--atom-border-subtle)',
    activeText: 'var(--atom-text-primary)',
    borderRadius: 'var(--atom-radius-sm)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  tabs: {
    activeBackground: 'var(--atom-bg-primary)',
    activeText: 'var(--atom-color-primary)',
    borderRadius: 'var(--atom-radius-none)',
    paddingX: 'var(--atom-space-4)',
    paddingY: 'var(--atom-space-2)',
    textColor: 'var(--atom-text-secondary)',
  },
};

/**
 * BottomNav — mobile bottom navigation (dogfood friction: apps had to
 * hand-roll this with raw safe-area/touch-target values).
 * Fixed bottom bar, safe-area inset padding, 44px minimum touch targets,
 * token colors only. Items render through the shared Button atom so they
 * inherit its status/focus-visible styling.
 */
export const BottomNav = React.forwardRef<HTMLElement, BottomNavProps>(function BottomNav({ items, value, defaultValue, onValueChange, variant = 'default', 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, locale, className = '', ...rest }, ref) {
  // Uncontrolled fallback: plan-generated mobile screens render BottomNav
  // with no state wiring; without internal state taps never moved the
  // active tab.
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  // A disabled tab can never be the uncontrolled active tab: the default
  // (or a defaultValue naming a disabled item) falls to the first
  // enabled item. A controlled value is the caller's word and is kept.
  const firstEnabledId = items.find((item) => !item.disabled)?.id;
  const uncontrolledCandidate = uncontrolledValue ?? firstEnabledId;
  const activeValue = value
    ?? (items.find((item) => item.id === uncontrolledCandidate)?.disabled
      ? firstEnabledId
      : uncontrolledCandidate);
  const tokens = VARIANT_TOKENS[variant];
  // Registry-scoped variables (generated CSS scopes edited bindings under
  // [data-component="bottom-nav"][data-variable="<variant>"]); fall back to
  // the semantic token map before that CSS is generated.
  const scoped = (key: string, fallback: string) =>
    `var(--atom-bottom-nav-${variant}-${key}, ${fallback})`;
  return (
    <nav
      ref={ref}
      {...pickDataAttrs(rest)}
      aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).bottomNav)}
      aria-labelledby={ariaLabelledBy}
      onKeyDown={(e) => {
        const btns = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'));
        const current = btns.indexOf(document.activeElement as HTMLElement);
        const next = current >= 0 ? nextNavIndex(e.key, current, btns.length) : null;
        if (next !== null) { e.preventDefault(); btns[next].focus(); }
      }}
      data-component="bottom-nav"
      data-variant={variant}
      data-variable={variant}
      className={`atom-bottom-nav ${className}`}
      style={{
        maxWidth: 'var(--atom-container-md, 430px)',
        gap: 'var(--atom-space-2)',
        padding: 'var(--atom-space-3)',
        paddingBottom: 'calc(var(--atom-space-3) + env(safe-area-inset-bottom))',
        background: 'var(--atom-bg-primary)',
        borderTop: '1px solid var(--atom-border-subtle)',
        boxSizing: 'border-box',
        zIndex: 40,
      }}
    >
      {items.map((item) => {
        const active = item.id === activeValue;
        const badge = item.badge === undefined || item.badge === '' || item.badge === 0
          ? undefined
          : String(item.badge);
        return (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            href={item.href}
            disabled={item.disabled}
            aria-label={badge
              ? (item.badgeLabel ?? `${item.label}, ${atomLabels(locale).badgeCount(badge)}`)
              : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={() => { if (value === undefined) setUncontrolledValue(item.id); onValueChange?.(item.id); }}
            className="atom-bottom-nav-item"
            style={{
              minHeight: 44,
              gap: 'var(--atom-space-1)',
              color: active ? scoped('activeText', tokens.activeText) : scoped('textColor', tokens.textColor),
              fontSize: 'var(--atom-typography-sm)',
              fontWeight: active ? 600 : 400,
              background: active ? scoped('activeBackground', tokens.activeBackground) : 'transparent',
              border: 'none',
              borderRadius: scoped('borderRadius', tokens.borderRadius),
              paddingLeft: scoped('paddingX', tokens.paddingX),
              paddingRight: scoped('paddingX', tokens.paddingX),
              paddingTop: scoped('paddingY', tokens.paddingY),
              paddingBottom: scoped('paddingY', tokens.paddingY),
              // tabs variant advertises an active underline indicator.
              // borderBottom (not boxShadow) so the Button focus-visible
              // ring stays visible for keyboard users.
              borderBottom: variant === 'tabs'
                ? `2px solid ${active ? scoped('activeText', tokens.activeText) : 'transparent'}`
                : undefined,
              cursor: item.disabled ? 'not-allowed' : 'pointer',
            }}
          >
            {item.icon}
            {badge ? (
              <span className="atom-bottom-nav-label-row">
                <span className="atom-bottom-nav-label">{item.label}</span>
                <span className="atom-bottom-nav-badge" aria-hidden="true">{badge}</span>
              </span>
            ) : (
              <span className="atom-bottom-nav-label">{item.label}</span>
            )}
          </Button>
        );
      })}
    </nav>
  );
});
BottomNav.displayName = 'BottomNav';
