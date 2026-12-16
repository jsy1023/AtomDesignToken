'use client';

import React from 'react';
import { nextNavIndex } from './keyboardNav';

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children?: React.ReactNode;
}
const TabsContext = React.createContext<{ value?: string; select: (v: string) => void }>({ select: () => {} });
export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ value, defaultValue, onValueChange, className = '', children, ...props }, ref) => {
    const [internal, setInternal] = React.useState(defaultValue);
    const current = value !== undefined ? value : internal;
    const select = (v: string) => { if (value === undefined) setInternal(v); onValueChange?.(v); };
    return (
      <TabsContext.Provider value={{ value: current, select }}>
        <div ref={ref} className={className} {...props}>{children}</div>
      </TabsContext.Provider>
    );
  }
);
Tabs.displayName = 'Tabs';

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  value?: string;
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
        const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])'));
        const current = tabs.indexOf(document.activeElement as HTMLElement);
        const next = current >= 0 ? nextNavIndex(e.key, current, tabs.length) : null;
        if (next !== null) { e.preventDefault(); tabs[next].focus(); tabs[next].click(); }
        onKeyDown?.(e);
      }}
      className={`inline-flex items-center p-1 rounded-(--radius) bg-(--bg-secondary) text-sm border border-(--border-subtle) ${className}`}
      {...props}
    >
      {children}
    </div>
  )
);
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ active, value, onClick, className = '', children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = active !== undefined ? active : value !== undefined && ctx.value === value;
    return (
    <button
      ref={ref}
      type="button"
      role="tab"
      aria-selected={isActive}
      tabIndex={props.tabIndex ?? (isActive || (active === undefined && ctx.value === undefined) ? 0 : -1)}
      onClick={(e) => { if (value !== undefined) ctx.select(value); onClick?.(e); }}
      className={`px-3 py-1.5 rounded-(--radius-sm) font-medium text-sm transition-colors ${
        isActive
          ? 'bg-(--bg-primary) text-(--text-primary) shadow-xs font-semibold'
          : 'text-(--text-secondary) hover:text-(--text-primary)'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
    );
  }
);
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ active, value, className = '', children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = active !== undefined ? active : value !== undefined && ctx.value === value;
    if (!isActive) return null;
    return (
      <div
        ref={ref}
        role="tabpanel"
        tabIndex={0}
        className={`p-4 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) text-sm leading-relaxed ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
TabsContent.displayName = 'TabsContent';
