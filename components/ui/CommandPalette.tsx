'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { nextNavIndex } from './keyboardNav';

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  items: CommandItem[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: CommandItem) => void;
  placeholder?: string;
  emptyText?: string;
  className?: string;
}

/** Cmd/Ctrl+K command palette: filter, arrow-key navigation, Enter to run, Esc to close. */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  items,
  open: openProp,
  onOpenChange,
  onSelect,
  placeholder = '명령 검색…',
  emptyText = '결과가 없습니다',
  className = '',
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) { setQuery(''); setActive(0); }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, openProp]);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      `${i.label} ${i.group ?? ''} ${i.keywords ?? ''}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => { setActive(0); }, [query]);

  if (!open) return null;

  const run = (item: CommandItem | undefined) => {
    if (!item || item.disabled) return;
    item.onSelect?.();
    onSelect?.(item);
    setOpen(false);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setActive((cur) => nextNavIndex(e.key, cur, filtered.length) ?? cur);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(filtered[active]);
    }
  };

  let lastGroup: string | undefined;
  return (
    <div className="atom-command-palette-backdrop" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="명령 팔레트"
        data-component="command-palette"
        className={`atom-command-palette ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          className="atom-command-palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="atom-command-palette-list"
          aria-activedescendant={filtered[active] ? `atom-command-${filtered[active].id}` : undefined}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKey}
        />
        <ul id="atom-command-palette-list" role="listbox" className="atom-command-palette-list">
          {filtered.length === 0 && <li className="atom-command-palette-empty">{emptyText}</li>}
          {filtered.map((item, i) => {
            const groupHeader = item.group && item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <React.Fragment key={item.id}>
                {groupHeader && <li className="atom-command-palette-group" aria-hidden="true">{groupHeader}</li>}
                <li>
                  <button
                    type="button"
                    id={`atom-command-${item.id}`}
                    role="option"
                    aria-selected={i === active}
                    disabled={item.disabled}
                    className={`atom-command-palette-item${i === active ? ' atom-command-palette-item--active' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => run(item)}
                  >
                    <span>{item.label}</span>
                    {item.hint && <kbd className="atom-command-palette-hint">{item.hint}</kbd>}
                  </button>
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

CommandPalette.displayName = 'CommandPalette';
