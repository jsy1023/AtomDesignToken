'use client';

import React from 'react';
import { Button } from './Button';

export interface BottomNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export type BottomNavVariant = 'default' | 'pills' | 'segmented' | 'tabs';

export interface BottomNavProps {
  items: BottomNavItem[];
  value: string;
  onValueChange: (id: string) => void;
  /** Registered variants (atom.manifest.json tokenBindings). */
  variant?: BottomNavVariant;
  className?: string;
}

/** Token bindings per registered variant, mirroring atom.manifest.json. */
const VARIANT_TOKENS: Record<BottomNavVariant, {
  activeBackground: string;
  activeText: string;
  borderRadius: string;
  paddingX: string;
  paddingY: string;
  textColor: string;
}> = {
  pills: {
    activeBackground: 'var(--atom-color-primary)',
    activeText: 'var(--atom-bg-primary)',
    borderRadius: 'var(--atom-radius-full)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  segmented: {
    activeBackground: 'var(--atom-color-primary)',
    activeText: 'var(--atom-bg-primary)',
    borderRadius: 'var(--atom-radius-sm)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  default: {
    activeBackground: 'var(--atom-border-subtle)',
    activeText: 'var(--atom-text-primary)',
    borderRadius: 'var(--atom-radius-sm)',
    paddingX: 'var(--atom-space-3)',
    paddingY: 'var(--atom-space-1)',
    textColor: 'var(--atom-text-secondary)',
  },
  tabs: {
    activeBackground: 'var(--atom-bg-primary)',
    activeText: 'var(--atom-color-primary)',
    borderRadius: 'var(--atom-radius-none)',
    paddingX: 'var(--atom-space-4)',
    paddingY: 'var(--atom-space-2)',
    textColor: 'var(--atom-text-secondary)',
  },
};

/**
 * BottomNav — mobile bottom navigation (dogfood friction: apps had to
 * hand-roll this with raw safe-area/touch-target values).
 * Fixed bottom bar, safe-area inset padding, 44px minimum touch targets,
 * token colors only. Items render through the shared Button atom so they
 * inherit its status/focus-visible styling.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ items, value, onValueChange, variant = 'default', className = '' }) => {
  const tokens = VARIANT_TOKENS[variant];
  return (
    <nav
      aria-label="Bottom navigation"
      data-component="bottom-nav"
      data-variant={variant}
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
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            aria-current={active ? 'page' : undefined}
            onClick={() => onValueChange(item.id)}
            className="flex flex-1 flex-col items-center justify-center"
            style={{
              minHeight: 44,
              gap: 'var(--atom-space-1)',
              color: active ? tokens.activeText : tokens.textColor,
              fontSize: 'var(--atom-font-size-sm, 0.875rem)',
              fontWeight: active ? 600 : 400,
              background: active ? tokens.activeBackground : 'transparent',
              border: 'none',
              borderRadius: tokens.borderRadius,
              paddingLeft: tokens.paddingX,
              paddingRight: tokens.paddingX,
              paddingTop: tokens.paddingY,
              paddingBottom: tokens.paddingY,
              cursor: 'pointer',
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </Button>
        );
      })}
    </nav>
  );
};
