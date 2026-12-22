'use client';
import React, { useState } from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';

export interface AvatarProps extends DataAttrs {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Registered variant (manifest): rounded-square swaps the circle for a rounded square. Omit for the default circle. */
  variant?: 'circle' | 'rounded-square';
  status?: 'online' | 'offline' | 'busy';
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  /** Profile navigation (comment author → profile page): renders an <a>
   * with avatar styling instead of a div, so middle-click,
   * open-in-new-tab and copy-link work and assistive tech announces a
   * link. Disabled links drop href and leave the tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external pages). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Download the linked file instead of navigating; a string sets the saved filename. Requires href. */
  download?: boolean | string;
  /** Inert avatar: no navigation, aria-disabled for assistive tech. */
  disabled?: boolean;
  /** Accessible name for the link/button surface (e.g. "김수영 프로필");
   * without it an initials-only avatar link is announced by its alt. */
  'aria-label'?: string;
  /** Current-page marker for a profile link in navigation (aria-current="page"). */
  'aria-current'?: boolean | 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
  onClick?: React.MouseEventHandler<HTMLAnchorElement | HTMLDivElement>;
  /** Keyboard handler; with onClick (no href) Enter/Space activate too. */
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  role?: string;
  tabIndex?: number;
  className?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement | HTMLAnchorElement, AvatarProps>(function Avatar({
  src,
  alt: altProp,
  fallback,
  size = 'md',
  variant,
  status,
  locale,
  href,
  target,
  rel,
  download,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-current': ariaCurrent,
  onClick,
  onKeyDown,
  role,
  tabIndex,
  className = '',
  ...rest
}, ref) {
  // Remember which src failed instead of a sticky boolean: a profile
  // photo that arrives (or changes) after mount must get its chance to
  // load instead of staying on the fallback forever.
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const alt = altProp ?? atomLabels(locale).avatarAlt;
  const showImage = Boolean(src) && errorSrc !== src;

  const inner = (
    <>

      {showImage ? (
        <img
          src={src}
          alt={alt}
          onError={() => setErrorSrc(src ?? null)}
          className="atom-avatar-img"
        />
      ) : (
        <span className="atom-avatar-fallback" role="img" aria-label={alt}>
          <span aria-hidden="true">{fallback || alt.slice(0, 2).toUpperCase()}</span>
        </span>
      )}
      {status && (
        <span
          className={`atom-avatar-status atom-avatar-status-${status}`}
          role="img"
          aria-label={atomLabels(locale)[status]}
        />
      )}
    </>
  );
  const avatarClassName = `atom-avatar atom-avatar-${size}${variant ? ` atom-avatar--${variant}` : ''} ${className}`;
  if (href !== undefined) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={disabled ? undefined : href}
        target={disabled ? undefined : target}
        rel={disabled ? undefined : safeLinkRel(target, rel)}
        download={disabled ? undefined : download}
        className={avatarClassName}
        tabIndex={disabled ? -1 : undefined}
        aria-disabled={disabled || undefined}
        aria-label={ariaLabel}
        aria-current={ariaCurrent}
        onClick={disabled ? (e) => e.preventDefault() : (onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined)}
        {...pickDataAttrs(rest)}
      >
        {inner}
        {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
      </a>
    );
  }
  // An onClick avatar without href is a button for keyboard/AT users,
  // not a mouse-only div (same contract as Card/NavbarBrand).
  const activatable = !!onClick && !disabled;
  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      className={avatarClassName}
      role={role ?? (activatable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (activatable ? 0 : undefined)}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabel}
        aria-current={ariaCurrent}
      onClick={disabled ? undefined : (onClick as React.MouseEventHandler<HTMLDivElement> | undefined)}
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
      {...pickDataAttrs(rest)}
    >
      {inner}
    </div>
  );
});
Avatar.displayName = 'Avatar';
