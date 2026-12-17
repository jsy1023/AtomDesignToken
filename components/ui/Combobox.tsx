'use client';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';

export interface ComboboxOption { value: string; label: string; disabled?: boolean; }
export interface ComboboxProps { options: ComboboxOption[];
  /** Controlled value. Omit for uncontrolled use (see defaultValue). */
  value?: string;
  /** Initial value when uncontrolled: picking updates the input itself,
      so generated screens without a parent state still work. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Form field name: the chosen value (not the typed label) rides a
      hidden input on submit. */
  name?: string;
  /** Input id, for an external <label htmlFor>. */
  id?: string; placeholder?: string; emptyText?: string; disabled?: boolean; className?: string;
  /** Visible label above the input, linked with htmlFor. Without it (or
      aria-label) the input's only name is its placeholder/value. */
  label?: string;
  /** Accessible name when no visible label is shown. */
  'aria-label'?: string;
  /** Validation message shown under the input; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the input when there is no error. */
  helperText?: string;
  'aria-describedby'?: string;
}

/** What the input shows: the search text while open, the selected label
    once closed. A half-typed query must never pose as the chosen value. */
export function comboboxDisplayValue(open: boolean, query: string, selectedLabel: string | undefined): string {
  return open ? query : selectedLabel ?? '';
}

export const Combobox: React.FC<ComboboxProps> = ({ options, value, defaultValue, onChange, name, id, placeholder = '검색', emptyText = '결과 없음', disabled, className = '', label, 'aria-label': ariaLabel, error, helperText, 'aria-describedby': ariaDescribedBy }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Unique per instance: option ids derived from raw values collide when two
  // comboboxes share values (and break on values containing spaces).
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-combobox-listbox-${uid}`;
  const inputId = id ?? `atom-combobox-input-${uid}`;
  const messageId = error || helperText ? `${inputId}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const filter = (q: string) => options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  const filtered = useMemo(() => filter(query), [options, query]);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const selected = options.find((o) => o.value === currentValue);
  const disabledFlags = (list: ComboboxOption[]) => list.map((o) => Boolean(o.disabled));
  const firstEnabled = (list: ComboboxOption[]) => nextEnabledNavIndex('Home', -1, disabledFlags(list)) ?? -1;

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelScheduledClose = () => {
    if (closeTimer.current !== null) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  };
  useEffect(() => cancelScheduledClose, []);
  // Every close path (pick, blur, Escape, Tab) goes through here so a
  // half-typed query is discarded: otherwise it stays in the closed input
  // looking like the selected value, and reopening shows a list filtered
  // by text the user already abandoned.
  const closeList = () => { cancelScheduledClose(); setOpen(false); setQuery(''); setActive(-1); };

  const openList = (list: ComboboxOption[] = filtered) => {
    // Refocusing within the blur grace period must not let the pending
    // blur-close fire and shut the list the user just reopened.
    cancelScheduledClose();
    setOpen(true);
    const selectedIndex = list.findIndex((o) => o.value === currentValue && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled(list));
  };
  const pick = (opt: ComboboxOption) => { if (opt.disabled) return; if (value === undefined) setUncontrolledValue(opt.value); onChange?.(opt.value); closeList(); };

  return (
    <div className={`atom-combobox ${label || error || helperText ? 'atom-field' : ''} ${className}`}>
      {label && <label htmlFor={inputId} className="atom-field-label">{label}</label>}
      {name && <input type="hidden" name={name} value={currentValue ?? ''} />}
      <input id={inputId} aria-label={label ? undefined : ariaLabel} className={`atom-combobox-input${error ? ' atom-field-invalid' : ''}`} role="combobox" aria-expanded={open} aria-controls={listboxId}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy}
        aria-haspopup="listbox" aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 && filtered[active] ? optionId(active) : undefined}
        placeholder={placeholder} disabled={disabled}
        value={comboboxDisplayValue(open, query, selected?.label)}
        onFocus={() => openList()}
        onBlur={() => { cancelScheduledClose(); closeTimer.current = setTimeout(closeList, 120); }}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(firstEnabled(filter(e.target.value))); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            if (!open) { openList(); return; }
            const next = nextEnabledNavIndex(e.key, active, disabledFlags(filtered));
            if (next !== null) setActive(next);
          }
          else if (e.key === 'Enter' && open && active >= 0 && filtered[active]) { e.preventDefault(); pick(filtered[active]); }
          else if (e.key === 'Escape') closeList();
          else if (e.key === 'Tab') closeList();
        }} />
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
      {open && (
        <ul className="atom-combobox-menu" role="listbox" id={listboxId}>
          {filtered.length === 0 && <li className="atom-combobox-empty" role="presentation">{emptyText}</li>}
          {filtered.map((opt, i) => (
            <li key={opt.value} id={optionId(i)} role="option" aria-selected={opt.value === currentValue}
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
