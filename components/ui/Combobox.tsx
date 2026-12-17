'use client';
import React, { useId, useMemo, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';

export interface ComboboxOption { value: string; label: string; disabled?: boolean; }
export interface ComboboxProps { options: ComboboxOption[]; value?: string; onChange?: (value: string) => void; placeholder?: string; emptyText?: string; disabled?: boolean; className?: string; }

export const Combobox: React.FC<ComboboxProps> = ({ options, value, onChange, placeholder = '검색', emptyText = '결과 없음', disabled, className = '' }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Unique per instance: option ids derived from raw values collide when two
  // comboboxes share values (and break on values containing spaces).
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-combobox-listbox-${uid}`;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const filter = (q: string) => options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  const filtered = useMemo(() => filter(query), [options, query]);
  const selected = options.find((o) => o.value === value);
  const disabledFlags = (list: ComboboxOption[]) => list.map((o) => Boolean(o.disabled));
  const firstEnabled = (list: ComboboxOption[]) => nextEnabledNavIndex('Home', -1, disabledFlags(list)) ?? -1;

  const openList = (list: ComboboxOption[] = filtered) => {
    setOpen(true);
    const selectedIndex = list.findIndex((o) => o.value === value && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled(list));
  };
  const pick = (opt: ComboboxOption) => { if (opt.disabled) return; onChange?.(opt.value); setQuery(''); setOpen(false); setActive(-1); };

  return (
    <div className={`atom-combobox ${className}`}>
      <input className="atom-combobox-input" role="combobox" aria-expanded={open} aria-controls={listboxId}
        aria-haspopup="listbox" aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 && filtered[active] ? optionId(active) : undefined}
        placeholder={placeholder} disabled={disabled}
        value={open ? query : selected?.label ?? query}
        onFocus={() => openList()}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(firstEnabled(filter(e.target.value))); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            if (!open) { openList(); return; }
            const next = nextEnabledNavIndex(e.key, active, disabledFlags(filtered));
            if (next !== null) setActive(next);
          }
          else if (e.key === 'Enter' && open && active >= 0 && filtered[active]) { e.preventDefault(); pick(filtered[active]); }
          else if (e.key === 'Escape') setOpen(false);
          else if (e.key === 'Tab') setOpen(false);
        }} />
      {open && (
        <ul className="atom-combobox-menu" role="listbox" id={listboxId}>
          {filtered.length === 0 && <li className="atom-combobox-empty" role="presentation">{emptyText}</li>}
          {filtered.map((opt, i) => (
            <li key={opt.value} id={optionId(i)} role="option" aria-selected={opt.value === value}
              aria-disabled={opt.disabled || undefined}
              className={`atom-combobox-option${i === active ? ' atom-combobox-option-active' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => { if (!opt.disabled) setActive(i); }}
              onClick={() => pick(opt)}>{opt.label}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
