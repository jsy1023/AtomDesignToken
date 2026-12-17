'use client';
import React, { useEffect, useId, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
export interface DropdownMenuItem { id: string; label: string; disabled?: boolean; variant?: 'default' | 'danger'; separatorBefore?: boolean; }
export interface DropdownMenuProps { trigger: React.ReactNode; items: DropdownMenuItem[]; onSelect?: (id: string) => void; className?: string; }
export const DropdownMenu: React.FC<DropdownMenuProps> = ({ trigger, items, onSelect, className = '' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();
  const disabledFlags = items.map((item) => !!item.disabled);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  const focusItem = (index: number | null) => { if (index !== null) itemRefs.current[index]?.focus(); };
  const closeAndRefocus = () => { setOpen(false); triggerRef.current?.focus(); };
  // Menu keyboard pattern: arrows/Home/End move between enabled items,
  // Escape closes and returns focus to the trigger, Tab closes the menu.
  const onMenuKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAndRefocus(); return; }
    if (e.key === 'Tab') { setOpen(false); return; }
    const next = nextEnabledNavIndex(e.key, index, disabledFlags);
    if (next !== null) { e.preventDefault(); focusItem(next); }
  };
  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const target = nextEnabledNavIndex(e.key, -1, disabledFlags);
      // Items mount on open; focus after the menu renders.
      requestAnimationFrame(() => focusItem(target));
    }
  };
  return (
    <div ref={ref} className={`atom-dropdown ${className}`}>
      <button ref={triggerRef} type="button" className="atom-dropdown-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)} onKeyDown={onTriggerKeyDown}>{trigger}</button>
      {open && (
        <ul id={menuId} className="atom-dropdown-menu" role="menu">
          {items.map((item, index) => (
            <li key={item.id}>
              {item.separatorBefore && <div className="atom-dropdown-separator" role="separator" />}
              <button ref={(el) => { itemRefs.current[index] = el; }} type="button" role="menuitem" disabled={item.disabled} tabIndex={-1}
                className={`atom-dropdown-item${item.variant === 'danger' ? ' atom-dropdown-item-danger' : ''}`}
                onKeyDown={(e) => onMenuKeyDown(e, index)}
                onClick={() => { onSelect?.(item.id); closeAndRefocus(); }}>{item.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
