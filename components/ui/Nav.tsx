'use client';
import React, { useState, useRef, useEffect } from 'react';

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
        ? 'text-(--accent-primary) font-bold border-b-2 border-(--accent-primary) -mb-[1px]'
        : 'text-(--text-secondary) hover:text-(--text-primary) border-b-2 border-transparent -mb-[1px]';
    } else {
      // default
      variantClasses = active
        ? 'atom-u-text-text-primary atom-u-font-semibold atom-u-bg-bg-secondary'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary-60';
    }

    const baseClasses = `inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-(--radius-sm) font-medium transition cursor-pointer select-none no-underline ${sizeClasses} ${variantClasses} ${
      disabled ? 'atom-u-opacity-50 atom-u-pointer-events-none atom-u-cursor-not-allowed' : ''
    } ${className}`;

    if (asButton) {
      return (
        <button
          ref={ref as any}
          type="button"
          disabled={disabled}
          aria-current={active ? 'page' : undefined}
          data-component="nav-link"
          className={baseClasses}
          {...(props as any)}
        >
          {icon && <span className="atom-u-shrink-0">{icon}</span>}
          <span>{children}</span>
          {badge && <span className="atom-u-shrink-0 atom-u-ml-1">{badge}</span>}
        </button>
      );
    }

    if (as === 'span') {
      return (
        <span
          ref={ref as any}
          aria-current={active ? 'page' : undefined}
          data-component="nav-link"
          className={baseClasses}
          {...(props as any)}
        >
          {icon && <span className="atom-u-shrink-0">{icon}</span>}
          <span>{children}</span>
          {badge && <span className="atom-u-shrink-0 atom-u-ml-1">{badge}</span>}
        </span>
      );
    }

    return (
      <a
        ref={ref as any}
        aria-current={active ? 'page' : undefined}
        data-component="nav-link"
        className={baseClasses}
        {...props}
      >
        {icon && <span className="atom-u-shrink-0">{icon}</span>}
        <span>{children}</span>
        {badge && <span className="atom-u-shrink-0 atom-u-ml-1">{badge}</span>}
      </a>
    );
  }
);
NavLink.displayName = 'NavLink';

export interface NavDropdownProps {
  label: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
  icon?: React.ReactNode;
}

export const NavDropdown: React.FC<NavDropdownProps> = ({
  label,
  active = false,
  children,
  className = '',
  triggerClassName = '',
  align = 'left',
  icon,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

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
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-component="nav-dropdown"
      className={`atom-u-relative atom-u-inline-block ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="true"
        aria-expanded={isOpen}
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
          role="menu"
          className={`atom-u-absolute atom-u-top-full atom-u-mt-1-5 ${
            align === 'right' ? 'atom-u-right-0' : 'atom-u-left-0'
          } atom-u-w-72 atom-u-p-2 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-z-50 atom-u-flex atom-u-flex-col atom-u-gap-1 atom-u-animate-in atom-u-fade-in atom-u-zoom-in-95 atom-u-duration-150`}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export interface NavDropdownItemProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'title'> {
  active?: boolean;
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  asButton?: boolean;
  as?: 'a' | 'button' | 'div';
}

export const NavDropdownItem = React.forwardRef<HTMLElement, NavDropdownItemProps>(
  (
    {
      active = false,
      icon,
      title,
      description,
      badge,
      asButton = false,
      as,
      className = '',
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

    const baseClass = `atom-u-w-full atom-u-flex atom-u-items-start atom-u-gap-2-5 atom-u-p-2 atom-u-rounded-radius-sm atom-u-transition atom-u-text-left atom-u-cursor-pointer atom-u-no-underline ${
      active
        ? 'atom-u-bg-accent-primary-10 atom-u-text-accent-primary'
        : 'atom-u-hover-bg-bg-secondary atom-u-text-text-primary'
    } ${className}`;

    if (asButton || as === 'button') {
      return (
        <button
          ref={ref as any}
          type="button"
          role="menuitem"
          className={baseClass}
          {...(props as any)}
        >
          {itemContent}
        </button>
      );
    }

    if (as === 'div' || (!props.href && as !== 'a')) {
      return (
        <div
          ref={ref as any}
          role="menuitem"
          className={baseClass}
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
        className={baseClass}
        {...props}
      >
        {itemContent}
      </a>
    );
  }
);
NavDropdownItem.displayName = 'NavDropdownItem';
