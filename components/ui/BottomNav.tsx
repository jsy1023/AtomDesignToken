'use client';

import React from 'react';

export interface BottomNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface BottomNavProps {
  items: BottomNavItem[];
  value: string;
  onValueChange: (id: string) => void;
  className?: string;
}

/**
 * BottomNav — mobile bottom navigation (dogfood friction: apps had to
 * hand-roll this with raw safe-area/touch-target values).
 * Fixed bottom bar, safe-area inset padding, 44px minimum touch targets,
 * token colors only.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ items, value, onValueChange, className = '' }) => (
  <nav
    aria-label="Bottom navigation"
    data-component="bottom-nav"
    className={`fixed bottom-0 left-1/2 flex w-full -translate-x-1/2 ${className}`}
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
      const active = item.id === value;
      return (
        <button
          key={item.id}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={() => onValueChange(item.id)}
          className="flex flex-1 flex-col items-center justify-center"
          style={{
            minHeight: 44,
            gap: 'var(--atom-space-1)',
            color: active ? 'var(--atom-color-primary)' : 'var(--atom-text-secondary, inherit)',
            fontSize: 'var(--atom-font-size-sm, 0.875rem)',
            fontWeight: active ? 600 : 400,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      );
    })}
  </nav>
);
