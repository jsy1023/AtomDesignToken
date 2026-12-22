'use client';

import React from 'react';
import { nextNavIndex } from './keyboardNav';
import { safeLinkRel } from './linkAttrs';
import { atomLabels, type AtomLocale } from './labels';

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Registered variant (manifest): underlined = underline indicator, pills = filled pill. Omit for the default look. */
  variant?: 'underlined' | 'pills';
  children?: React.ReactNode;
}

interface TabsContextValue {
  value?: string;
  select: (v: string) => void;
  baseId?: string;
}
const TabsContext = React.createContext<TabsContextValue>({ select: () => {} });

// Trigger and panel ids derive from one base id per Tabs group, so a screen
// reader can announce the panel by its tab (aria-labelledby) and the tab by
// its panel (aria-controls). Without the linkage the tablist is a row of
// buttons and the panel an unnamed region. Overriding a trigger/panel `id`
// also requires overriding the matching aria-controls/aria-labelledby.
function tabId(baseId: string | undefined, value: string | undefined): string | undefined {
  if (!baseId || value === undefined) return undefined;
  return `${baseId}-tab-${value.replace(/[^A-Za-z0-9_-]+/g, '-')}`;
}
function panelId(baseId: string | undefined, value: string | undefined): string | undefined {
  if (!baseId || value === undefined) return undefined;
  return `${baseId}-panel-${value.replace(/[^A-Za-z0-9_-]+/g, '-')}`;
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ value, defaultValue, onValueChange, variant, className = '', id, children, ...props }, ref) => {
    const [internal, setInternal] = React.useState(defaultValue);
    const generatedId = React.useId().replace(/:/g, '');
    const current = value !== undefined ? value : internal;
    const select = (v: string) => { if (value === undefined) setInternal(v); onValueChange?.(v); };
    const baseId = id ?? `atom-tabs-${generatedId}`;
    return (
      <TabsContext.Provider value={{ value: current, select, baseId }}>
        <div ref={ref} id={id} className={[variant ? `atom-tabs atom-tabs--${variant}` : '', className].filter(Boolean).join(' ')} {...props}>{children}</div>
      </TabsContext.Provider>
    );
  }
);
Tabs.displayName = 'Tabs';

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  value?: string;
  /** Page-navigation tab (settings/account subpages): renders an <a>
   * with tab styling instead of a button, so middle-click,
   * open-in-new-tab and copy-link work. Link tabs stay in the tab
   * order and arrow keys only move focus (no navigation until
   * Enter/click). Disabled links drop href and leave the tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external pages). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
}
export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  active?: boolean;
  value?: string;
}

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className = '', children, onKeyDown, ...props }, ref) => (
    <div
      ref={ref}
      role="tablist"
      onKeyDown={(e) => {
        const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled]):not([aria-disabled="true"])'));
        const current = tabs.indexOf(document.activeElement as HTMLElement);
        const next = current >= 0 ? nextNavIndex(e.key, current, tabs.length) : null;
        // Link tabs are navigation: arrows only move focus, Enter or
        // click follows the href. Automatic activation would navigate
        // on every arrow press.
        if (next !== null) { e.preventDefault(); tabs[next].focus(); if (tabs[next].tagName !== 'A') tabs[next].click(); }
        onKeyDown?.(e);
      }}
      className={`atom-tabs-list ${className}`}
      {...props}
    >
      {children}
    </div>
  )
);
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, TabsTriggerProps>(
  ({ active, value, href, target, rel, locale, onClick, className = '', id, disabled, 'aria-controls': ariaControls, children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = active !== undefined ? active : value !== undefined && ctx.value === value;
    const triggerClassName = `atom-tabs-trigger ${isActive ? 'atom-tabs-trigger-active' : 'atom-tabs-trigger-inactive'} ${className}`;
    if (href !== undefined) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          target={disabled ? undefined : target}
          rel={disabled ? undefined : safeLinkRel(target, rel)}
          role="tab"
          id={id ?? tabId(ctx.baseId, value)}
          aria-controls={ariaControls ?? panelId(ctx.baseId, value)}
          aria-selected={isActive}
          aria-disabled={disabled || undefined}
          tabIndex={props.tabIndex ?? (disabled ? -1 : 0)}
          onClick={disabled
            ? (e) => e.preventDefault()
            : (e) => { if (value !== undefined) ctx.select(value); (onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined)?.(e); }}
          className={triggerClassName}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
          {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
    }
    return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      role="tab"
      id={id ?? tabId(ctx.baseId, value)}
      aria-controls={ariaControls ?? panelId(ctx.baseId, value)}
      aria-selected={isActive}
      disabled={disabled}
      tabIndex={props.tabIndex ?? (disabled ? -1 : isActive || (active === undefined && ctx.value === undefined) ? 0 : -1)}
      onClick={(e) => { if (value !== undefined) ctx.select(value); onClick?.(e); }}
      className={`atom-tabs-trigger ${isActive ? 'atom-tabs-trigger-active' : 'atom-tabs-trigger-inactive'} ${className}`}
      {...props}
    >
      {children}
    </button>
    );
  }
);
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ active, value, className = '', id, 'aria-labelledby': ariaLabelledBy, children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = active !== undefined ? active : value !== undefined && ctx.value === value;
    if (!isActive) return null;
    return (
      <div
        ref={ref}
        role="tabpanel"
        id={id ?? panelId(ctx.baseId, value)}
        aria-labelledby={ariaLabelledBy ?? tabId(ctx.baseId, value)}
        tabIndex={0}
        className={`atom-tabs-content ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
TabsContent.displayName = 'TabsContent';
