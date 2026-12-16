'use client';
import React, { useMemo, useState } from 'react';
export interface ComboboxOption { value: string; label: string; disabled?: boolean; }
export interface ComboboxProps { options: ComboboxOption[]; value?: string; onChange?: (value: string) => void; placeholder?: string; emptyText?: string; disabled?: boolean; className?: string; }
export const Combobox: React.FC<ComboboxProps> = ({ options, value, onChange, placeholder = '검색', emptyText = '결과 없음', disabled, className = '' }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const filtered = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())), [options, query]);
  const selected = options.find((o) => o.value === value);
  const pick = (opt: ComboboxOption) => { if (opt.disabled) return; onChange?.(opt.value); setQuery(''); setOpen(false); };
  return (
    <div className={`atom-combobox ${className}`}>
      <input className="atom-combobox-input" role="combobox" aria-expanded={open} aria-activedescendant={open && filtered[active] ? `atom-combobox-${filtered[active].value}` : undefined}
        placeholder={placeholder} disabled={disabled}
        value={open ? query : selected?.label ?? query}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter' && open && filtered[active]) { e.preventDefault(); pick(filtered[active]); }
          else if (e.key === 'Escape') setOpen(false);
        }} />
      {open && (
        <ul className="atom-combobox-menu" role="listbox">
          {filtered.length === 0 && <li className="atom-combobox-empty">{emptyText}</li>}
          {filtered.map((opt, i) => (
            <li key={opt.value}>
              <button type="button" id={`atom-combobox-${opt.value}`} role="option" aria-selected={opt.value === value} disabled={opt.disabled}
                className={`atom-combobox-option${i === active ? ' atom-combobox-option-active' : ''}`}
                onMouseDown={(e) => e.preventDefault()} onClick={() => pick(opt)}>{opt.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
