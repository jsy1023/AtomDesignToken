'use client';
import React from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { safeLinkRel } from './linkAttrs';

export type SidebarVariant = 'default' | 'pills' | 'bordered' | 'floating';
export type SidebarSize = 'sm' | 'md' | 'lg';

export interface SidebarProps extends React.HTMLAttributes<HTMLElement> {
  collapsed?: boolean;
  variable?: string;
  variant?: SidebarVariant | string;
  componentType?: string;
  size?: SidebarSize;
  width?: string;
  collapsedWidth?: string;
  /** Internal strings language. Default 'ko'. Names the complementary
   * landmark when no aria-label/aria-labelledby is given. */
  locale?: AtomLocale;
}

export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  (
    {
      collapsed = false,
      variable = 'default',
      variant,
      componentType,
      size = 'md',
      width,
      collapsedWidth = '72px',
      locale,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      className = '',
      style,
      children,
      ...props
    },
    ref
  ) => {
    // size picks the expanded width (md keeps the historical 260px);
    // an explicit width prop wins over size, collapsed wins over both.
    const sizeWidth = size === 'sm' ? '208px' : size === 'lg' ? '320px' : '260px';
    const currentWidth = collapsed ? collapsedWidth : width ?? sizeWidth;
    const activeVar = variant || variable;
    const typeClass = componentType ? `atom-sidebar--type-${componentType}` : '';

    return (
      <aside
        ref={ref}
        data-component="sidebar"
        data-variable={activeVar}
        data-type={componentType}
        data-collapsed={collapsed}
        style={{ width: currentWidth, ...style }}
        className={`atom-sidebar atom-sidebar--${activeVar} atom-sidebar--${size} ${typeClass} atom-u-shrink-0 ${
          componentType ? '' : 'atom-u-bg-bg-secondary-40'
        } atom-u-border-e atom-u-border-border-subtle atom-u-flex atom-u-flex-col atom-u-h-full atom-u-transition-width atom-u-duration-200 atom-u-select-none ${className}`}
        aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? atomLabels(locale).sidebar)}
        aria-labelledby={ariaLabelledBy}
        {...props}
      >
        {children}
      </aside>
    );
  }
);
Sidebar.displayName = 'Sidebar';

export interface SidebarHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const SidebarHeader = React.forwardRef<HTMLDivElement, SidebarHeaderProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`atom-u-h-16 atom-u-px-4 atom-u-shrink-0 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-border-b atom-u-border-border-subtle-70 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
SidebarHeader.displayName = 'SidebarHeader';

export interface SidebarContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const SidebarContent = React.forwardRef<HTMLDivElement, SidebarContentProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`atom-u-flex-1 atom-u-overflow-y-auto atom-u-px-3 atom-u-py-4 atom-u-space-y-6 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
SidebarContent.displayName = 'SidebarContent';

export interface SidebarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  /** Controlled open state. Omit for uncontrolled use (see defaultOpen). */
  open?: boolean;
  /** Called whenever a collapsible group opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

export const SidebarGroup = React.forwardRef<HTMLDivElement, SidebarGroupProps>(
  (
    {
      label,
      collapsible = false,
      defaultOpen = true,
      open: controlledOpen,
      onOpenChange,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
    const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
    const setIsOpen = (next: boolean) => {
      if (controlledOpen === undefined) setUncontrolledOpen(next);
      if (next !== isOpen) onOpenChange?.(next);
    };
    const panelId = React.useId();
    const headerClassName =
      'atom-u-px-3 atom-u-py-1-5 atom-u-text-11px atom-u-font-mono atom-u-font-bold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-muted atom-u-truncate atom-u-flex atom-u-items-center atom-u-justify-between';

    return (
      <div ref={ref} data-component="sidebar-group" className={`atom-u-space-y-1 ${className}`} {...props}>
        {label &&
          (collapsible ? (
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className={`${headerClassName} atom-u-w-full atom-u-text-start atom-u-cursor-pointer atom-u-select-none atom-u-hover-text-text-primary`}
            >
              <span>{label}</span>
              <svg
                aria-hidden="true"
                focusable="false"
                className={`atom-u-w-3-5 atom-u-h-3-5 atom-u-transition-transform atom-u-duration-200 ${isOpen ? 'atom-u-rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <div className={headerClassName}>
              <span>{label}</span>
            </div>
          ))}
        {/* A controlled `open` gates visibility even without `collapsible`,
            so a parent can hide a plain group; uncontrolled plain groups
            always show their children as before. */}
        {(collapsible || controlledOpen !== undefined ? isOpen : true) &&
          (collapsible ? <div id={panelId}>{children}</div> : children)}
      </div>
    );
  }
);
SidebarGroup.displayName = 'SidebarGroup';

export interface SidebarGroupLabelProps extends React.HTMLAttributes<HTMLDivElement> {}

export const SidebarGroupLabel = React.forwardRef<HTMLDivElement, SidebarGroupLabelProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`atom-u-px-3 atom-u-py-1-5 atom-u-text-11px atom-u-font-mono atom-u-font-bold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-muted atom-u-truncate ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
SidebarGroupLabel.displayName = 'SidebarGroupLabel';

export interface SidebarMenuProps extends React.HTMLAttributes<HTMLUListElement> {}

export const SidebarMenu = React.forwardRef<HTMLUListElement, SidebarMenuProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <ul ref={ref} className={`atom-u-space-y-0-5 atom-u-list-none atom-u-m-0 atom-u-p-0 ${className}`} {...props}>
        {children}
      </ul>
    );
  }
);
SidebarMenu.displayName = 'SidebarMenu';

export interface SidebarMenuItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'onClick'> {
  /** Label mode: renders a real button. Children mode: handler on the <li>. */
  onClick?: React.MouseEventHandler<HTMLElement>;
  active?: boolean;
  /** Disabled label item (e.g. "coming soon"). Children mode: disable the child control instead. */
  disabled?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  label?: React.ReactNode;
  /** Real navigation target (label mode): renders a link instead of a
      button/div, so the item can be middle-clicked, link-copied, and
      crawled. A disabled link drops its href and leaves the tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external docs). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}

export const SidebarMenuItem = React.forwardRef<HTMLLIElement, SidebarMenuItemProps>(
  ({ active = false, disabled = false, icon, badge, label, href, target, rel, locale, className = '', children, onClick, ...props }, ref) => {
    const labelContent = (
      <>
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
          <span className="atom-u-truncate">{label}</span>
        </div>
        {badge && <span className="atom-u-shrink-0 atom-u-ms-2">{badge}</span>}
      </>
    );
    const labelClassName = `atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-transition atom-u-select-none ${
      active
        ? 'atom-u-bg-accent-primary atom-u-text-bg-primary atom-u-font-semibold'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary'
    } ${disabled ? 'atom-u-opacity-50 atom-u-cursor-not-allowed' : ''}`;
    return (
      <li ref={ref} data-active={active} className={`atom-u-list-none ${className}`} onClick={children ? onClick : undefined} {...props}>
        {children ? (
          children
        ) : href !== undefined ? (
          <a
            href={disabled ? undefined : href}
            target={disabled ? undefined : target}
            rel={disabled ? undefined : safeLinkRel(target, rel)}
            aria-current={active ? 'page' : undefined}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            onClick={disabled ? (e) => e.preventDefault() : onClick}
            className={`${labelClassName} atom-u-no-underline ${disabled ? '' : 'atom-u-cursor-pointer'}`}
          >
            {labelContent}
            {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
          </a>
        ) : onClick || disabled ? (
          // Label + onClick is a real button (keyboard, focus, disabled),
          // not a cursor-pointer div with the handler on the <li>.
          <button
            type="button"
            disabled={disabled}
            aria-current={active ? 'page' : undefined}
            onClick={onClick}
            className={`${labelClassName} ${disabled ? '' : 'atom-u-cursor-pointer'}`}
          >
            {labelContent}
          </button>
        ) : (
          <div aria-current={active ? 'page' : undefined} className={labelClassName}>
            {labelContent}
          </div>
        )}
      </li>
    );
  }
);
SidebarMenuItem.displayName = 'SidebarMenuItem';

export interface SidebarMenuButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  collapsed?: boolean;
  /** Real navigation target: renders a link instead of a button (see
      SidebarMenuItem href). A disabled link drops its href. */
  href?: string;
  target?: string;
  rel?: string;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(
  (
    {
      active = false,
      icon,
      badge,
      collapsed = false,
      disabled = false,
      href,
      target,
      rel,
      locale,
      onClick,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const itemClassName = `atom-u-w-full atom-u-flex atom-u-items-center atom-u-gap-3 atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-transition ${disabled ? 'atom-u-opacity-50 atom-u-cursor-not-allowed' : 'atom-u-cursor-pointer'} ${
      collapsed ? 'atom-u-justify-center atom-u-px-2' : 'atom-u-justify-between'
    } ${
      active
        ? 'atom-u-bg-color-primary atom-u-text-white atom-u-font-semibold'
        : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-primary'
    } ${className}`;
    const itemContent = (
      <>
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
          {!collapsed && <span className="atom-u-truncate">{children}</span>}
        </div>
        {!collapsed && badge && <span className="atom-u-shrink-0">{badge}</span>}
      </>
    );
    const title = collapsed && typeof children === 'string' ? children : undefined;
    if (href !== undefined) {
      return (
        <a
          ref={ref as never}
          href={disabled ? undefined : href}
          target={disabled ? undefined : target}
          rel={disabled ? undefined : safeLinkRel(target, rel)}
          aria-current={active ? 'page' : undefined}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          title={title}
          className={`${itemClassName} atom-u-no-underline`}
          onClick={disabled ? (e) => e.preventDefault() : (onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>)}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {itemContent}
          {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
    }
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        aria-current={active ? 'page' : undefined}
        title={title}
        className={itemClassName}
        onClick={onClick}
        {...props}
      >
        {itemContent}
      </button>
    );
  }
);
SidebarMenuButton.displayName = 'SidebarMenuButton';

export interface SidebarFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const SidebarFooter = React.forwardRef<HTMLDivElement, SidebarFooterProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`atom-u-p-3 atom-u-shrink-0 atom-u-border-t atom-u-border-border-subtle-70 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
SidebarFooter.displayName = 'SidebarFooter';

export interface SidebarToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  collapsed?: boolean;
  onToggle?: () => void;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const SidebarToggle = React.forwardRef<HTMLButtonElement, SidebarToggleProps>(
  ({ collapsed = false, onToggle, locale, className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? atomLabels(locale).sidebarExpand : atomLabels(locale).sidebarCollapse}
        className={`atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary atom-u-transition ${className}`}
        {...props}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          className={`atom-u-w-4 atom-u-h-4 atom-u-transition-transform atom-u-duration-200 ${collapsed ? 'atom-u-rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
        </svg>
      </button>
    );
  }
);
SidebarToggle.displayName = 'SidebarToggle';

export interface SidebarSubMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  /** Controlled open state. Omit for uncontrolled use (see defaultOpen). */
  open?: boolean;
  /** Called whenever the sub-menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

export const SidebarSubMenu = React.forwardRef<HTMLDivElement, SidebarSubMenuProps>(({
  label,
  icon,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className = '',
  children,
  ...props
}, ref) => {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setIsOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    if (next !== isOpen) onOpenChange?.(next);
  };
  const panelId = React.useId();

  return (
    <div ref={ref} data-component="sidebar-sub-menu" className={`atom-u-space-y-0-5 ${className}`} {...props}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary atom-u-transition atom-u-cursor-pointer atom-u-select-none"
      >
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
          <span className="atom-u-truncate">{label}</span>
        </div>
        <div className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-shrink-0 atom-u-ms-2">
          {badge && <span>{badge}</span>}
          <svg
            aria-hidden="true"
            focusable="false"
            className={`atom-u-w-3-5 atom-u-h-3-5 atom-u-transition-transform atom-u-duration-200 atom-u-text-text-muted ${
              isOpen ? 'atom-u-rotate-90' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div id={panelId} className="atom-u-ps-6 atom-u-pe-1 atom-u-py-0-5 atom-u-space-y-0-5 atom-u-border-s atom-u-border-border-subtle atom-u-ms-4">
          {children}
        </div>
      )}
    </div>
  );
});

SidebarSubMenu.displayName = 'SidebarSubMenu';

// 🔄 SideMenu Aliases for 100% unified naming & backwards compatibility
export const SideMenu = Sidebar;
export const SideMenuGroup = SidebarGroup;
export const SideMenuItem = SidebarMenuItem;
export const SideSubMenu = SidebarSubMenu;
