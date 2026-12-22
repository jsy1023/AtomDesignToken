import React from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { safeLinkRel } from './linkAttrs';

export interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  sticky?: boolean;
  bordered?: boolean;
  /** Translucent (95%) background; no backdrop blur (no-slop rule). */
  blur?: boolean;
  variable?: string;
  innerClassName?: string;
  mobileMenu?: React.ReactNode;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const Navbar = React.forwardRef<HTMLElement, NavbarProps>(
  (
    {
      sticky = false,
      bordered = true,
      blur = false,
      variable = 'default',
      innerClassName = 'atom-u-h-14',
      className = '',
      mobileMenu,
      locale: _locale,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <header
        ref={ref}
        data-component="navbar"
        data-variable={variable}
        className={`atom-navbar atom-navbar--${variable} ${
          sticky ? 'atom-u-sticky atom-u-top-0 atom-u-z-40' : 'atom-u-relative'
        } ${bordered ? 'atom-u-border-b atom-u-border-border-subtle' : ''} ${
          blur ? 'atom-u-bg-bg-primary-95' : 'atom-u-bg-bg-primary'
        } atom-u-w-full atom-u-transition-colors ${className}`}
        {...props}
      >
        <div className={`atom-u-max-w-7xl atom-u-mx-auto atom-u-px-4 atom-u-sm-px-6 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-4 ${innerClassName}`}>
          {children}
        </div>
        {mobileMenu}
      </header>
    );
  }
);
Navbar.displayName = 'Navbar';

export interface NavbarBrandProps extends React.HTMLAttributes<HTMLDivElement> {
  href?: string;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
  /** Link target (e.g. '_blank' for an external home). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
}

export const NavbarBrand = React.forwardRef<HTMLDivElement, NavbarBrandProps>(
  ({ href, target, rel, locale, className = '', children, onClick, onKeyDown, ...props }, ref) => {
    // A brand with neither href nor onClick is plain text — it must not
    // look clickable. An onClick brand (no href) is a button for
    // keyboard/AT users, not a mouse-only div.
    const clickable = !!href || !!onClick;
    const content = (
      <div
        ref={ref}
        role={!href && onClick ? 'button' : undefined}
        tabIndex={!href && onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (!href && onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            (e.currentTarget as HTMLDivElement).click();
          }
        }}
        className={`atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-font-bold atom-u-text-base atom-u-text-text-primary atom-u-tracking-tight atom-u-select-none ${clickable ? 'atom-u-cursor-pointer' : ''} ${className}`}
        {...props}
      >
        {children}
      </div>
    );

    if (href) {
      return (
        <a href={href} target={target} rel={safeLinkRel(target, rel)} className="atom-u-no-underline">
          {content}
          {target === '_blank' && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
    }
    return content;
  }
);
NavbarBrand.displayName = 'NavbarBrand';

export interface NavbarNavProps extends React.HTMLAttributes<HTMLElement> {
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const NavbarNav = React.forwardRef<HTMLElement, NavbarNavProps>(
  ({ locale, className = '', children, ...props }, ref) => {
    return (
      <nav
        ref={ref}
        aria-label={atomLabels(locale).mainMenu}
        className={`atom-u-hidden atom-u-lg-flex atom-u-items-center atom-u-gap-1 atom-u-text-sm atom-u-font-medium atom-u-shrink-0 ${className}`}
        {...props}
      >
        {children}
      </nav>
    );
  }
);
NavbarNav.displayName = 'NavbarNav';

export interface NavbarLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean;
  /** Disabled link (e.g. "coming soon"): not navigable or focusable. */
  disabled?: boolean;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}

export const NavbarLink = React.forwardRef<HTMLAnchorElement, NavbarLinkProps>(
  ({ active = false, disabled = false, className = '', children, href, target, rel, locale, onClick, tabIndex, ...props }, ref) => {
    return (
      <a
        ref={ref}
        aria-current={active ? 'page' : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        href={disabled ? undefined : href}
        target={disabled ? undefined : target}
        rel={disabled ? undefined : safeLinkRel(target, rel)}
        onClick={disabled ? (e) => e.preventDefault() : onClick}
        className={`atom-u-px-3 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-transition-colors atom-u-text-sm atom-u-font-medium ${
          active
            ? 'atom-u-text-accent-primary atom-u-font-semibold atom-u-bg-accent-primary-10'
            : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary'
        } ${disabled ? 'atom-u-opacity-50 atom-u-pointer-events-none atom-u-cursor-not-allowed' : ''} ${className}`}
        {...props}
      >
        {children}
        {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
      </a>
    );
  }
);
NavbarLink.displayName = 'NavbarLink';

export interface NavbarActionsProps extends React.HTMLAttributes<HTMLDivElement> {}

export const NavbarActions = React.forwardRef<HTMLDivElement, NavbarActionsProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-sm-gap-3 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
NavbarActions.displayName = 'NavbarActions';

export interface NavbarToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isOpen?: boolean;
  onToggle?: () => void;
  /** id of the NavbarMobileMenu this toggle opens/closes (aria-controls). */
  controlsId?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const NavbarToggle = React.forwardRef<HTMLButtonElement, NavbarToggleProps>(
  ({ isOpen = false, onToggle, controlsId, locale, className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        aria-label={isOpen ? atomLabels(locale).menuClose : atomLabels(locale).menuOpen}
        aria-expanded={isOpen}
        aria-controls={controlsId}
        className={`atom-u-lg-hidden atom-u-p-2 atom-u-rounded-radius-sm atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary atom-u-transition ${className}`}
        {...props}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          className="atom-u-w-5 atom-u-h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>
    );
  }
);
NavbarToggle.displayName = 'NavbarToggle';

export interface NavbarMobileMenuProps extends React.HTMLAttributes<HTMLElement> {
  isOpen: boolean;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const NavbarMobileMenu = React.forwardRef<HTMLElement, NavbarMobileMenuProps>(({
  isOpen,
  locale,
  className = '',
  children,
  ...props
}, ref) => {
  if (!isOpen) return null;
  return (
    <nav
      ref={ref}
      aria-label={atomLabels(locale).mobileMenu}
      data-component="navbar-mobile-menu"
      className={`atom-u-lg-hidden atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-px-4 atom-u-py-3 atom-u-space-y-3 ${className}`}
      {...props}
    >
      {children}
    </nav>
  );
});
NavbarMobileMenu.displayName = 'NavbarMobileMenu';
