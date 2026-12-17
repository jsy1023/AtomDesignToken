'use client';
import React from 'react';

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
}

export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  (
    {
      collapsed = false,
      variable = 'default',
      variant,
      componentType,
      size = 'md',
      width = '260px',
      collapsedWidth = '72px',
      className = '',
      style,
      children,
      ...props
    },
    ref
  ) => {
    const currentWidth = collapsed ? collapsedWidth : width;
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
        className={`atom-sidebar atom-sidebar--${activeVar} ${typeClass} atom-u-shrink-0 ${
          componentType ? '' : 'atom-u-bg-bg-secondary-40'
        } atom-u-border-r atom-u-border-border-subtle atom-u-flex atom-u-flex-col atom-u-h-full atom-u-transition-width atom-u-duration-200 atom-u-select-none ${className}`}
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
}

export const SidebarGroup = React.forwardRef<HTMLDivElement, SidebarGroupProps>(
  ({ label, collapsible = false, defaultOpen = true, className = '', children, ...props }, ref) => {
    const [isOpen, setIsOpen] = React.useState(defaultOpen);

    return (
      <div ref={ref} data-component="sidebar-group" className={`atom-u-space-y-1 ${className}`} {...props}>
        {label && (
          <div
            onClick={collapsible ? () => setIsOpen(!isOpen) : undefined}
            className={`atom-u-px-3 atom-u-py-1-5 atom-u-text-11px atom-u-font-mono atom-u-font-bold atom-u-uppercase atom-u-tracking-wider atom-u-text-text-muted atom-u-truncate atom-u-flex atom-u-items-center atom-u-justify-between ${
              collapsible ? 'atom-u-cursor-pointer atom-u-select-none atom-u-hover-text-text-primary' : ''
            }`}
          >
            <span>{label}</span>
            {collapsible && (
              <svg
                className={`atom-u-w-3-5 atom-u-h-3-5 atom-u-transition-transform atom-u-duration-200 ${isOpen ? 'atom-u-rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            )}
          </div>
        )}
        {(!collapsible || isOpen) && children}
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

export interface SidebarMenuItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  active?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  label?: React.ReactNode;
}

export const SidebarMenuItem = React.forwardRef<HTMLLIElement, SidebarMenuItemProps>(
  ({ active = false, icon, badge, label, className = '', children, ...props }, ref) => {
    return (
      <li ref={ref} data-active={active} className={`atom-u-list-none ${className}`} {...props}>
        {children ? (
          children
        ) : (
          <div
            className={`atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-transition atom-u-cursor-pointer atom-u-select-none ${
              active
                ? 'atom-u-bg-accent-primary atom-u-text-bg-primary atom-u-font-semibold'
                : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary'
            }`}
          >
            <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
              {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
              <span className="atom-u-truncate">{label}</span>
            </div>
            {badge && <span className="atom-u-shrink-0 atom-u-ml-2">{badge}</span>}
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
}

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(
  (
    {
      active = false,
      icon,
      badge,
      collapsed = false,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type="button"
        aria-current={active ? 'page' : undefined}
        title={collapsed && typeof children === 'string' ? children : undefined}
        className={`atom-u-w-full atom-u-flex atom-u-items-center atom-u-gap-3 atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-transition atom-u-cursor-pointer ${
          collapsed ? 'atom-u-justify-center atom-u-px-2' : 'atom-u-justify-between'
        } ${
          active
            ? 'atom-u-bg-color-primary atom-u-text-white atom-u-font-semibold'
            : 'atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-primary'
        } ${className}`}
        {...props}
      >
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
          {!collapsed && <span className="atom-u-truncate">{children}</span>}
        </div>
        {!collapsed && badge && <span className="atom-u-shrink-0">{badge}</span>}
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
}

export const SidebarToggle = React.forwardRef<HTMLButtonElement, SidebarToggleProps>(
  ({ collapsed = false, onToggle, className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
        className={`atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary atom-u-transition ${className}`}
        {...props}
      >
        <svg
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
}

export const SidebarSubMenu: React.FC<SidebarSubMenuProps> = ({
  label,
  icon,
  badge,
  defaultOpen = false,
  className = '',
  children,
  ...props
}) => {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);

  return (
    <div data-component="sidebar-sub-menu" className={`atom-u-space-y-0-5 ${className}`} {...props}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-3 atom-u-py-2 atom-u-rounded-radius-sm atom-u-text-xs atom-u-sm-text-sm atom-u-font-medium atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-hover-bg-bg-secondary atom-u-transition atom-u-cursor-pointer atom-u-select-none"
      >
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
          {icon && <span className="atom-u-shrink-0 atom-u-w-4 atom-u-h-4 atom-u-flex atom-u-items-center atom-u-justify-center">{icon}</span>}
          <span className="atom-u-truncate">{label}</span>
        </div>
        <div className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-shrink-0 atom-u-ml-2">
          {badge && <span>{badge}</span>}
          <svg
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
        <div className="atom-u-pl-6 atom-u-pr-1 atom-u-py-0-5 atom-u-space-y-0-5 atom-u-border-l atom-u-border-border-subtle atom-u-ml-4">
          {children}
        </div>
      )}
    </div>
  );
};
SidebarSubMenu.displayName = 'SidebarSubMenu';

// 🔄 SideMenu Aliases for 100% unified naming & backwards compatibility
export const SideMenu = Sidebar;
export const SideMenuGroup = SidebarGroup;
export const SideMenuItem = SidebarMenuItem;
export const SideSubMenu = SidebarSubMenu;
