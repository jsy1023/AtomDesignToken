'use client';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';

export interface ComboboxOption { value: string; label: string; disabled?: boolean; }
export interface ComboboxProps extends DataAttrs { options: ComboboxOption[];
  /** Controlled value. Omit for uncontrolled use (see defaultValue). */
  value?: string;
  /** Initial value when uncontrolled: picking updates the input itself,
      so generated screens without a parent state still work. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Form field name: the chosen value (not the typed label) rides a
      hidden input on submit. */
  name?: string;
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  /** Input id, for an external <label htmlFor>. */
  id?: string; placeholder?: string; emptyText?: string;
  /** Options are being fetched: input is aria-busy and the open menu
      shows a loading row (stale options stay pickable below it). */
  loading?: boolean;
  /** Menu row shown while loading. Defaults to the locale string. */
  loadingText?: string; /** Internal strings language. Default 'ko'. */ locale?: AtomLocale; disabled?: boolean; className?: string;
  /** Visible label above the input, linked with htmlFor. Without it (or
      aria-label) the input's only name is its placeholder/value. */
  label?: string;
  /** Accessible name when no visible label is shown. */
  'aria-label'?: string;
  /** Validation message shown under the input; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the input when there is no error. */
  helperText?: string;
  /** Required choice: label gets a * marker; the input carries native required. */
  required?: boolean;
  /** Read-only confirmation value: input stays focusable and submitted
      (native readonly), but the listbox never opens. Unlike disabled. */
  readOnly?: boolean;
  /** Focus this control on mount (first field of a form/dialog), like native autoFocus. Ignored while disabled. */
  autoFocus?: boolean;
  /** Browser autofill hint. Defaults to 'off': the combobox has its own
      listbox, and the browser autofill dropdown would overlay it. Pass
      e.g. 'country-name' for an address combobox that should autofill. */
  autoComplete?: string;
  'aria-describedby'?: string;
  /** Fires when focus enters the control (for touched/focus styling). */
  onFocus?: () => void;
  /** Fires when focus leaves the whole control — validate on blur here. */
  onBlur?: () => void;
  /** Show a one-click clear (×) button while a value is selected, so a
      filter can return to the empty/placeholder state. Clearing fires
      onChange('') and onClear. Hidden while empty, disabled or readOnly. */
  clearable?: boolean;
  /** Fires after the clear button empties the selection. */
  onClear?: () => void;
}

/** What the input shows: the search text while open, the selected label
    once closed. A half-typed query must never pose as the chosen value. */
export function comboboxDisplayValue(open: boolean, query: string, selectedLabel: string | undefined): string {
  return open ? query : selectedLabel ?? '';
}

// Ref forwards to the text input (focus-first-error contract).
export const Combobox = React.forwardRef<HTMLInputElement, ComboboxProps>(function Combobox({ options, value, defaultValue, onChange, name, form, id, placeholder, emptyText, loading, loadingText, locale, disabled, className = '', label, 'aria-label': ariaLabel, error, helperText, required, readOnly, autoFocus, autoComplete = 'off', 'aria-describedby': ariaDescribedBy, onFocus, onBlur, clearable, onClear, ...rest }, ref) {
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
  const rootRef = useRef<HTMLDivElement>(null);
  useFormReset(rootRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
    closeList();
  }, form);

  const openList = (list: ComboboxOption[] = filtered) => {
    // Refocusing within the blur grace period must not let the pending
    // blur-close fire and shut the list the user just reopened.
    cancelScheduledClose();
    setOpen(true);
    const selectedIndex = list.findIndex((o) => o.value === currentValue && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled(list));
  };
  const pick = (opt: ComboboxOption) => { if (opt.disabled || readOnly) return; if (value === undefined) setUncontrolledValue(opt.value); onChange?.(opt.value); closeList(); };
  const showClear = Boolean(clearable && currentValue && !disabled && !readOnly);
  const clearSelection = () => { if (value === undefined) setUncontrolledValue(undefined); onChange?.(''); onClear?.(); closeList(); };

  return (
    <div ref={rootRef} className={`atom-combobox ${label || error || helperText ? 'atom-field' : ''} ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {label && <label htmlFor={inputId} className="atom-field-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
      {name && <input type="hidden" name={name} form={form} value={currentValue ?? ''} />}
      <div className="atom-field-wrap">
      <input ref={ref} id={inputId} {...pickDataAttrs(rest)} aria-label={label ? undefined : ariaLabel} className={`atom-combobox-input${error ? ' atom-field-invalid' : ''}${showClear ? ' atom-combobox-input-clearable' : ''}`} role="combobox" aria-busy={loading || undefined} aria-expanded={open} aria-controls={listboxId}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy} required={required} aria-required={required || undefined}
        aria-haspopup="listbox" aria-autocomplete="list" readOnly={readOnly} aria-readonly={readOnly || undefined}
        aria-activedescendant={open && active >= 0 && filtered[active] ? optionId(active) : undefined}
        placeholder={placeholder ?? atomLabels(locale).comboboxPlaceholder} disabled={disabled} autoFocus={autoFocus && !disabled} autoComplete={autoComplete}
        spellCheck={false} autoCapitalize="none" autoCorrect="off" enterKeyHint="done"
        value={comboboxDisplayValue(open, query, selected?.label)}
        onFocus={() => { if (!readOnly) openList(); }}
        onBlur={() => { cancelScheduledClose(); closeTimer.current = setTimeout(closeList, 120); }}
        onChange={(e) => { if (readOnly) return; setQuery(e.target.value); setOpen(true); setActive(firstEnabled(filter(e.target.value))); }}
        onKeyDown={(e) => {
          if (readOnly) { if (e.key === 'Escape' || e.key === 'Tab') closeList(); return; }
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
      {showClear && (
        <div className="atom-field-actions">
          <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearSelection}
            onMouseDown={(e) => e.preventDefault()} onClick={clearSelection}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      </div>
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
      {open && (
        <ul className="atom-combobox-menu" role="listbox" id={listboxId} aria-busy={loading || undefined}>
          {loading && <li className="atom-combobox-loading" role="presentation">{loadingText ?? atomLabels(locale).optionsLoading}</li>}
          {!loading && filtered.length === 0 && <li className="atom-combobox-empty" role="presentation">{emptyText ?? atomLabels(locale).comboboxEmpty}</li>}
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
});
Combobox.displayName = 'Combobox';
