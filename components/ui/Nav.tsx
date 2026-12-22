'use client';
import React, { useState, useRef, useEffect, useId } from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';
import { safeLinkRel } from './linkAttrs';
import { nextEnabledNavIndex, typeaheadIndex, typeaheadQuery, type TypeaheadState } from './keyboardNav';

export type NavVariant = 'default' | 'pills' | 'tabs' | 'segmented';
export type NavSize = 'sm' | 'md' | 'lg';
export type NavOrientation = 'horizontal' | 'vertical';

const NavContext = React.createContext<{
  variant: NavVariant;
  size: NavSize;
  orientation: NavOrientation;
}>({
  variant: 'default',
  size: 'md',
  orientation: 'horizontal',
});

export interface NavProps extends React.HTMLAttributes<HTMLElement> {
  variant?: NavVariant;
  size?: NavSize;
  orientation?: NavOrientation;
  fluid?: boolean;
  /** Internal strings language. Default 'ko'. Names the nav landmark
   * when no aria-label/aria-labelledby is given. */
  locale?: AtomLocale;
}

/**
 * 🧭 Nav (Universal Navigation Component)
 * AtomSystem 표준 탐색(네비게이션) 원자 컴포넌트입니다.
 * - variant: default (기본 텍스트 링크), pills (알약형 필터/버튼), tabs (언더라인 탭), segmented (박스형 분할 컨트롤)
 * - orientation: horizontal (가로), vertical (세로)
 */
export const Nav = React.forwardRef<HTMLElement, NavProps>(
  (
    {
      variant = 'default',
      size = 'md',
      orientation = 'horizontal',
      fluid = false,
      locale,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const isPills = variant === 'pills';
    const isSegmented = variant === 'segmented';
    const isTabs = variant === 'tabs';

    const containerStyle = isSegmented
      ? 'atom-u-p-1 atom-u-rounded-radius atom-u-bg-bg-secondary-80 atom-u-border atom-u-border-border-subtle'
      : isPills
      ? 'atom-u-p-1-5 atom-u-rounded-radius atom-u-bg-bg-secondary-60 atom-u-border atom-u-border-border-subtle atom-u-flex-wrap'
      : isTabs
      ? 'atom-u-border-b atom-u-border-border-subtle atom-u-gap-6'
      : 'atom-u-gap-1';

    const orientationStyle = orientation === 'vertical' ? 'atom-u-flex-col' : 'atom-u-flex-row atom-u-items-center';

    return (
      <NavContext.Provider value={{ variant, size, orientation }}>
        <nav
          ref={ref}
          data-component="nav"
          data-variant={variant}
          data-orientation={orientation}
          className={`atom-nav atom-nav--${variant} atom-u-flex ${orientationStyle} ${containerStyle} ${
            fluid ? 'atom-u-w-full' : ''
          } ${className}`}
          aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).nav)}
          aria-labelledby={ariaLabelledBy}
          {...props}
        >
          {children}
        </nav>
      </NavContext.Provider>
    );
  }
);
Nav.displayName = 'Nav';

export interface NavItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  active?: boolean;
}

export const NavItem = React.forwardRef<HTMLLIElement, NavItemProps>(
  ({ active = false, className = '', children, ...props }, ref) => {
    return (
      <li
        ref={ref}
        data-component="nav-item"
        className={`atom-u-list-none atom-u-inline-flex atom-u-items-center atom-u-relative ${className}`}
        {...props}
      >
        {children}
      </li>
    );
  }
);
NavItem.displayName = 'NavItem';

export interface NavLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  variant?: NavVariant;
  size?: NavSize;
  asButton?: boolean;
  as?: 'a' | 'span';
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
  onClick?: (e: React.MouseEvent<any>) => void;
}

export const NavLink = React.forwardRef<HTMLAnchorElement & HTMLButtonElement, NavLinkProps>(
  (
    {
      active = false,
      disabled = false,
      icon,
      badge,
      variant: overrideVariant,
      size: overrideSize,
      asButton = false,
      as = 'a',
      locale,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const context = React.useContext(NavContext);
    const variant = overrideVariant || context.variant;
    const size = overrideSize || context.size;

    const sizeClasses =
      size === 'sm'
        ? 'atom-u-text-xs atom-u-px-2-5 atom-u-py-1'
        : size === 'lg'
        ? 'atom-u-text-base atom-u-px-4 atom-u-py-2-5'
        : 'atom-u-text-sm atom-u-px-3 atom-u-py-1-5';

    let variantClasses = '';
    if (variant === 'pills' || variant === 'segmented') {
      variantClasses = active
        ? 'atom-u-bg-accent-primary atom-u-text-bg-primary atom-u-font-semibold'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary';
    } else if (variant === 'tabs') {
      variantClasses = active
        ? 'atom-u-text-accent-primary atom-u-font-bold atom-u-border-b-2 atom-u-border-accent-primary atom-u--mb-px'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-border-b-2 atom-u-border-transparent atom-u--mb-px';
    } else {
      // default
      variantClasses = active
        ? 'atom-u-text-text-primary atom-u-font-semibold atom-u-bg-bg-secondary'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary-60';
    }

    const baseClasses = `atom-u-inline-flex atom-u-items-center atom-u-gap-1-5 atom-u-whitespace-nowrap atom-u-shrink-0 atom-u-rounded-radius-sm atom-u-font-medium atom-u-transition atom-u-cursor-pointer atom-u-select-none atom-u-no-underline ${sizeClasses} ${variantClasses} ${
      disabled ? 'atom-u-opacity-50 atom-u-pointer-events-none atom-u-cursor-not-allowed' : ''
    } ${className}`;

    // href/onClick are handled per element below: a disabled anchor must
    // not stay keyboard-focusable or navigable (pointer-events-none only
    // blocked the mouse), and href must not leak onto <button>/<span>.
    const { href, onClick, target, rel, ...restProps } = props;
    const guardedOnClick = disabled
      ? (e: React.MouseEvent<any>) => e.preventDefault()
      : onClick;

    if (asButton) {
      return (
        <button
          ref={ref as any}
          type="button"
          disabled={disabled}
          aria-current={active ? 'page' : undefined}
          data-component="nav-link"
          className={baseClasses}
          onClick={guardedOnClick}
          {...(restProps as any)}
        >
          {icon && <span className="atom-u-shrink-0">{icon}</span>}
          <span>{children}</span>
          {badge && <span className="atom-u-shrink-0 atom-u-ms-1">{badge}</span>}
        </button>
      );
    }

    if (as === 'span') {
      return (
        <span
          ref={ref as any}
          aria-current={active ? 'page' : undefined}
          aria-disabled={disabled || undefined}
          data-component="nav-link"
          className={baseClasses}
          onClick={guardedOnClick}
          {...(restProps as any)}
        >
          {icon && <span className="atom-u-shrink-0">{icon}</span>}
          <span>{children}</span>
          {badge && <span className="atom-u-shrink-0 atom-u-ms-1">{badge}</span>}
        </span>
      );
    }

    return (
      <a
        ref={ref as any}
        aria-current={active ? 'page' : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
        href={disabled ? undefined : href}
        target={disabled ? undefined : target}
        rel={disabled ? undefined : safeLinkRel(target, rel)}
        data-component="nav-link"
        className={baseClasses}
        onClick={guardedOnClick}
        {...restProps}
      >
        {icon && <span className="atom-u-shrink-0">{icon}</span>}
        <span>{children}</span>
        {badge && <span className="atom-u-shrink-0 atom-u-ms-1">{badge}</span>}
        {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
      </a>
    );
  }
);
NavLink.displayName = 'NavLink';

export interface NavDropdownProps extends DataAttrs {
  label: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
  icon?: React.ReactNode;
  /** Controlled open state. Omit for uncontrolled use (see defaultOpen). */
  open?: boolean;
  /** Open on first render when uncontrolled. */
  defaultOpen?: boolean;
  /** Called whenever the dropdown opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

export const NavDropdown = React.forwardRef<HTMLDivElement, NavDropdownProps>(({
  label,
  active = false,
  children,
  className = '',
  triggerClassName = '',
  align = 'left',
  icon,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...rest
}, ref) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setIsOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    if (next !== isOpen) onOpenChange?.(next);
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typeaheadRef = useRef<TypeaheadState | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const menuId = useId();

  // APG menu pattern, same as DropdownMenu: items live outside the tab
  // order, arrows/Home/End/typeahead move between enabled items, Escape
  // closes and returns focus to the trigger, Tab closes the menu.
  const menuItems = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  const itemDisabled = (el: HTMLElement) =>
    el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true';
  const focusItem = (index: number | null) => {
    if (index !== null) menuItems()[index]?.focus();
  };
  const closeAndRefocus = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };
  const typeahead = (e: React.KeyboardEvent, current: number) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const hit = typeaheadQuery(typeaheadRef.current, e.key, Date.now());
    if (!hit) return false;
    typeaheadRef.current = hit.state;
    const items = menuItems();
    const target = typeaheadIndex(
      items.map((el) => el.textContent ?? ''),
      items.map(itemDisabled),
      current,
      hit.query,
    );
    if (target !== null) {
      e.preventDefault();
      focusItem(target);
    }
    return true;
  };
  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      setIsOpen(false);
      return;
    }
    // Click/hover-opened menus keep focus on the trigger; typeahead
    // works there too.
    if (isOpen && typeahead(e, -1)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setIsOpen(true);
      const items = menuItems();
      const target = nextEnabledNavIndex(e.key, -1, items.map(itemDisabled));
      // Items mount on open; focus after the menu renders. When already
      // open the query above already saw them.
      requestAnimationFrame(() => {
        const mounted = menuItems();
        focusItem(nextEnabledNavIndex(e.key, -1, mounted.map(itemDisabled)) ?? target);
      });
    }
  };
  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeAndRefocus();
      return;
    }
    if (e.key === 'Tab') {
      setIsOpen(false);
      return;
    }
    // A search field inside the menu keeps its own keys.
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const items = menuItems();
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (typeahead(e, current)) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const next = nextEnabledNavIndex(e.key, current, items.map(itemDisabled));
    if (next !== null) {
      e.preventDefault();
      focusItem(next);
    }
  };
  // Menu items are reached with arrows, not Tab: one tab stop (the
  // trigger) per menu. An explicit tabIndex on a child still wins.
  const menuChildren = React.Children.map(children, (child) =>
    React.isValidElement(child) &&
    child.type !== React.Fragment &&
    (child.props as Record<string, unknown>).tabIndex === undefined
      ? React.cloneElement(child as React.ReactElement<Record<string, unknown>>, { tabIndex: -1 })
      : child,
  );

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, controlledOpen, onOpenChange]);

  return (
    <div
      {...pickDataAttrs(rest)}
      ref={(node) => {
        containerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-component="nav-dropdown"
      className={`atom-u-relative atom-u-inline-block ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-current={active ? 'page' : undefined}
        className={`atom-u-inline-flex atom-u-items-center atom-u-gap-1-5 atom-u-px-3 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-text-sm atom-u-font-medium atom-u-transition atom-u-cursor-pointer atom-u-select-none ${
          active || isOpen
            ? 'atom-u-text-text-primary atom-u-font-semibold atom-u-bg-bg-secondary'
            : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary-60'
        } ${triggerClassName}`}
      >
        {icon && <span className="atom-u-shrink-0">{icon}</span>}
        <span>{label}</span>
        <svg
          aria-hidden="true"
          focusable="false"
          className={`atom-u-w-3-5 atom-u-h-3-5 atom-u-transition-transform atom-u-duration-200 ${isOpen ? 'atom-u-rotate-180' : 'atom-u-opacity-60'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={onMenuKeyDown}
          className={`atom-u-absolute atom-u-top-full atom-u-mt-1-5 ${
            align === 'right' ? 'atom-u-right-0' : 'atom-u-left-0'
          } atom-u-w-72 atom-u-p-2 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-z-50 atom-u-flex atom-u-flex-col atom-u-gap-1 atom-u-animate-in atom-u-fade-in atom-u-zoom-in-95 atom-u-duration-150`}
        >
          {menuChildren}
        </div>
      )}
    </div>
  );
});
NavDropdown.displayName = 'NavDropdown';


export interface NavDropdownItemProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'title'> {
  active?: boolean;
  /** Disabled item (e.g. "coming soon"): not navigable, clickable, or focusable. */
  disabled?: boolean;
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  asButton?: boolean;
  as?: 'a' | 'button' | 'div';
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}

export const NavDropdownItem = React.forwardRef<HTMLElement, NavDropdownItemProps>(
  (
    {
      active = false,
      disabled = false,
      icon,
      title,
      description,
      badge,
      asButton = false,
      as,
      className = '',
      href,
      target,
      rel,
      locale,
      onClick,
      onKeyDown,
      tabIndex,
      ...props
    },
    ref
  ) => {
    const itemContent = (
      <>
        {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-text-accent-primary atom-u-mt-0-5">{icon}</span>}
        <div className="atom-u-flex-1 atom-u-min-w-0">
          <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2">
            <span className={`atom-u-text-xs atom-u-font-semibold ${active ? 'atom-u-text-accent-primary' : 'atom-u-text-text-primary'}`}>
              {title}
            </span>
            {badge && <span className="atom-u-shrink-0">{badge}</span>}
          </div>
          {description && (
            <p className="atom-u-text-11px atom-u-text-text-secondary atom-u-truncate atom-u-mt-0-5 atom-u-leading-snug">
              {description}
            </p>
          )}
        </div>
      </>
    );

    const baseClass = `atom-u-w-full atom-u-flex atom-u-items-start atom-u-gap-2-5 atom-u-p-2 atom-u-rounded-radius-sm atom-u-transition atom-u-text-start atom-u-cursor-pointer atom-u-no-underline ${
      active
        ? 'atom-u-bg-accent-primary-10 atom-u-text-accent-primary'
        : 'atom-u-hover-bg-bg-secondary atom-u-text-text-primary'
    } ${disabled ? 'atom-u-opacity-50 atom-u-pointer-events-none atom-u-cursor-not-allowed' : ''} ${className}`;
    const guardedOnClick = disabled
      ? (e: React.MouseEvent<any>) => e.preventDefault()
      : onClick;

    if (asButton || as === 'button') {
      return (
        <button
          ref={ref as any}
          type="button"
          role="menuitem"
          disabled={disabled}
          className={baseClass}
          onClick={guardedOnClick}
          onKeyDown={onKeyDown}
          tabIndex={tabIndex}
          {...(props as any)}
        >
          {itemContent}
        </button>
      );
    }

    if (as === 'div' || (!href && as !== 'a')) {
      // A div menuitem with onClick must be keyboard-operable, not
      // mouse-only; disabled removes it from the tab order.
      return (
        <div
          ref={ref as any}
          role="menuitem"
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : tabIndex ?? (onClick ? 0 : undefined)}
          className={baseClass}
          onClick={guardedOnClick}
          onKeyDown={(e) => {
            onKeyDown?.(e as any);
            if (!disabled && onClick && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              (e.currentTarget as HTMLDivElement).click();
            }
          }}
          {...(props as any)}
        >
          {itemContent}
        </div>
      );
    }

    return (
      <a
        ref={ref as any}
        role="menuitem"
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        href={disabled ? undefined : href}
        target={disabled ? undefined : target}
        rel={disabled ? undefined : safeLinkRel(target, rel)}
        className={baseClass}
        onClick={guardedOnClick}
        onKeyDown={onKeyDown}
        {...props}
      >
        {itemContent}
        {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
      </a>
    );
  }
);
NavDropdownItem.displayName = 'NavDropdownItem';
