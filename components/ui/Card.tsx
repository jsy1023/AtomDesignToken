import React from 'react';
import { safeLinkRel } from './linkAttrs';
import { atomLabels, type AtomLocale } from './labels';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  variable?: string;
  /** Registered type (manifest): outlined/elevated/flat/accent-border.
   * Omit for the default elevated surface; wins over `variable` paint. */
  componentType?: 'outlined' | 'elevated' | 'flat' | 'accent-border';
  /** Navigation card (product/article → detail): renders an <a> with card
   * styling instead of a div, so middle-click, open-in-new-tab and
   * copy-link work and assistive tech announces a link, not a button.
   * Implies interactive styling. Disabled links drop href and leave the
   * tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external pages). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Download the linked file instead of navigating; a string sets the saved filename. Requires href. */
  download?: boolean | string;
  /** Inert card (e.g. a not-yet-available product): no navigation, no
   * activation, aria-disabled for assistive tech. */
  disabled?: boolean;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}

export const Card = React.forwardRef<HTMLDivElement | HTMLAnchorElement, CardProps>(
  ({ interactive = false, variable = 'elevated', componentType, href, target, rel, download, disabled = false, locale, className = '', children, onClick, onKeyDown, role, tabIndex, ...props }, ref) => {
    const isInteractive = interactive || href !== undefined;
    const cardClassName = `atom-card ${isInteractive && !disabled ? 'atom-card-interactive' : ''} atom-card--${variable}${componentType ? ` atom-card--${componentType}` : ''} ${className}`;
    if (href !== undefined) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          target={disabled ? undefined : target}
          rel={disabled ? undefined : safeLinkRel(target, rel)}
          download={disabled ? undefined : download}
          data-component="card"
          data-variable={variable}
          data-type={componentType}
          className={cardClassName}
          role={role}
          tabIndex={disabled ? -1 : tabIndex}
          aria-disabled={disabled || undefined}
          onClick={disabled ? (e) => e.preventDefault() : (onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined)}
          onKeyDown={onKeyDown as React.KeyboardEventHandler<HTMLAnchorElement> | undefined}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
          {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
    }
    // An interactive card with a click handler is a button for keyboard
    // and screen-reader users too, not a mouse-only div: the CSS already
    // ships a :focus-visible outline for .atom-card-interactive, but a
    // plain div is never focusable so it could never show. Interactive
    // without onClick stays a hover-only surface (no fake button).
    const activatable = interactive && !!onClick && !disabled;
    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        data-component="card"
        data-variable={variable}
        data-type={componentType}
        className={cardClassName}
        role={role ?? (activatable ? 'button' : undefined)}
        tabIndex={tabIndex ?? (activatable ? 0 : undefined)}
        aria-disabled={disabled || undefined}
        onClick={disabled ? undefined : onClick}
        onKeyDown={
          activatable
            ? (e) => {
                onKeyDown?.(e);
                if (e.defaultPrevented) return;
                // Keydowns bubbling from a nested control belong to it.
                if (e.target !== e.currentTarget) return;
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
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-header" className={`atom-card-header ${className}`} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', ...props }, ref) => (
    <h3 ref={ref} data-slot="card-title" className={`atom-card-title ${className}`} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className = '', ...props }, ref) => (
    <p ref={ref} data-slot="card-description" className={`atom-card-description ${className}`} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-content" className={`atom-card-content ${className}`} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-footer" className={`atom-card-footer ${className}`} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';
