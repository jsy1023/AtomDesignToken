'use client';
import React, { useEffect, useRef, useState } from 'react';
export interface DropdownMenuItem { id: string; label: string; disabled?: boolean; variant?: 'default' | 'danger'; separatorBefore?: boolean; }
export interface DropdownMenuProps { trigger: React.ReactNode; items: DropdownMenuItem[]; onSelect?: (id: string) => void; className?: string; }
export const DropdownMenu: React.FC<DropdownMenuProps> = ({ trigger, items, onSelect, className = '' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  return (
    <div ref={ref} className={`atom-dropdown ${className}`}>
      <button type="button" className="atom-dropdown-trigger" aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>{trigger}</button>
      {open && (
        <ul className="atom-dropdown-menu" role="menu">
          {items.map((item) => (
            <li key={item.id}>
              {item.separatorBefore && <div className="atom-dropdown-separator" role="separator" />}
              <button type="button" role="menuitem" disabled={item.disabled} className={`atom-dropdown-item${item.variant === 'danger' ? ' atom-dropdown-item-danger' : ''}`}
                onClick={() => { onSelect?.(item.id); setOpen(false); }}>{item.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
