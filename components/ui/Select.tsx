'use client';
import React, { useState, useRef, useEffect, useId } from 'react';
import { nextEnabledNavIndex, typeaheadIndex, typeaheadQuery, type TypeaheadState } from './keyboardNav';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends DataAttrs {
  options: SelectOption[];
  /** Controlled value. Omit for uncontrolled use (see defaultValue). */
  value?: string;
  /** Initial value when uncontrolled: picking updates the trigger itself,
      so generated screens without a parent state still work. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Form field name: the current value rides a hidden input on submit. */
  name?: string;
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  /** Trigger id, for an external <label htmlFor>. */
  id?: string;
  placeholder?: string;
  /** Options are being fetched: trigger is aria-busy and the open menu
      shows a loading row instead of an empty listbox. */
  loading?: boolean;
  /** Menu row shown while loading. Defaults to the locale string. */
  loadingText?: string;
  /** Menu row shown when there are no options at all. */
  emptyText?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  disabled?: boolean;
  className?: string;
  /** Visible label above the trigger; also the trigger's accessible name.
      Without it (or aria-label) screen readers announce only the selected
      value, so two selects in one form are indistinguishable. */
  label?: string;
  /** Accessible name when no visible label is shown. */
  'aria-label'?: string;
  /** Validation message shown under the trigger; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the trigger when there is no error. */
  helperText?: string;
  /** Required choice: label gets a * marker and the trigger aria-required. */
  required?: boolean;
  /** Read-only confirmation value: trigger stays focusable and the value
      still submits, but the listbox never opens. Unlike disabled. */
  readOnly?: boolean;
  /** Focus this control on mount (first field of a form/dialog), like native autoFocus. Ignored while disabled. */
  autoFocus?: boolean;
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

// Ref forwards to the trigger button so a form can focus the first
// invalid field, same contract as Input/Textarea/Checkbox.
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(function Select({
  options,
  value,
  defaultValue,
  onChange,
  name,
  form,
  id,
  placeholder,
  loading,
  loadingText,
  emptyText,
  locale,
  disabled,
  className = '',
  label,
  'aria-label': ariaLabel,
  error,
  helperText,
  required,
  readOnly,
  autoFocus,
  'aria-describedby': ariaDescribedBy,
  'aria-labelledby': ariaLabelledBy,
  onFocus,
  onBlur,
  clearable,
  onClear,
  ...rest
}, ref) {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const typeaheadRef = useRef<TypeaheadState | null>(null);
  // Unique per instance so aria-controls/activedescendant never point at
  // another Select's listbox when several are on one page.
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-select-listbox-${uid}`;
  const labelId = `atom-select-label-${uid}`;
  const messageId = error || helperText ? `atom-select-${uid}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  useFormReset(containerRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
    setIsOpen(false);
    setActive(-1);
  }, form);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const selectedOption = options.find((opt) => opt.value === currentValue);
  const disabledFlags = options.map((o) => Boolean(o.disabled));

  const openList = () => {
    if (disabled || readOnly) return;
    setIsOpen(true);
    const selectedIndex = options.findIndex((o) => o.value === currentValue && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : nextEnabledNavIndex('Home', -1, disabledFlags) ?? -1);
  };
  const closeList = () => { setIsOpen(false); setActive(-1); };
  const showClear = Boolean(clearable && currentValue && !disabled && !readOnly);
  const clearSelection = () => {
    if (value === undefined) setUncontrolledValue(undefined);
    onChange?.('');
    onClear?.();
    closeList();
  };
  const pick = (opt: SelectOption) => {
    if (opt.disabled || readOnly) return;
    if (value === undefined) setUncontrolledValue(opt.value);
    onChange?.(opt.value);
    closeList();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeList();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`atom-select ${label || error || helperText ? 'atom-field' : ''} ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {label && (
        <span id={labelId} className="atom-field-label">
          {label}{required ? <span aria-hidden="true"> *</span> : null}
        </span>
      )}
      {name && <input type="hidden" name={name} form={form} value={currentValue ?? ''} />}
      <div className="atom-field-wrap">
      <button
        ref={ref}
        type="button"
        id={id}
        className={`atom-select-trigger${error ? ' atom-field-invalid' : ''}${showClear ? ' atom-select-trigger-clearable' : ''}`}
        disabled={disabled}
        autoFocus={autoFocus && !disabled}
        onClick={() => (isOpen ? closeList() : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            if (!isOpen) { openList(); return; }
            const next = nextEnabledNavIndex(e.key, active, disabledFlags);
            if (next !== null) setActive(next);
          } else if ((e.key === 'Enter' || e.key === ' ') && isOpen && active >= 0 && options[active]) {
            e.preventDefault();
            pick(options[active]);
          } else if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            closeList();
          } else if (e.key === 'Tab' && isOpen) {
            closeList();
          } else if (!e.ctrlKey && !e.metaKey && !e.altKey && !disabled && !readOnly) {
            // Typeahead like native <select>: typing an option's first
            // letter(s) opens the listbox on the match (Enter confirms,
            // same as arrow-open), instead of arrowing through every row.
            const hit = typeaheadQuery(typeaheadRef.current, e.key, Date.now());
            if (hit) {
              typeaheadRef.current = hit.state;
              const target = typeaheadIndex(
                options.map((o) => o.label), disabledFlags, isOpen ? active : -1, hit.query,
              );
              if (target !== null) { e.preventDefault(); setIsOpen(true); setActive(target); }
            }
          }
        }}
        aria-label={label || ariaLabelledBy ? undefined : ariaLabel}
        aria-labelledby={label ? labelId : ariaLabelledBy}
        aria-busy={loading || undefined}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={isOpen && active >= 0 && options[active] ? optionId(active) : undefined}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-readonly={readOnly || undefined}
        aria-describedby={describedBy}
        {...pickDataAttrs(rest)}
      >
        <span>{selectedOption ? selectedOption.label : placeholder ?? atomLabels(locale).selectPlaceholder}</span>
        <span className="atom-select-arrow" aria-hidden="true" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>
          ▼
        </span>
      </button>
      {showClear && (
        <div className="atom-field-actions atom-select-clear">
          <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearSelection} onClick={clearSelection}>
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
      {isOpen && (
        <ul className="atom-select-menu" role="listbox" id={listboxId} aria-busy={loading || undefined}>
          {loading && (
            <li className="atom-select-loading" role="presentation">{loadingText ?? atomLabels(locale).optionsLoading}</li>
          )}
          {!loading && options.length === 0 && (
            <li className="atom-select-empty" role="presentation">{emptyText ?? atomLabels(locale).selectEmpty}</li>
          )}
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={optionId(i)}
              className={`atom-select-option${i === active ? ' atom-select-option-active' : ''}`}
              role="option"
              aria-selected={opt.value === currentValue}
              aria-disabled={opt.disabled || undefined}
              onMouseEnter={() => { if (!opt.disabled) setActive(i); }}
              onClick={() => pick(opt)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
Select.displayName = 'Select';
export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={['atom-native-select', className].filter(Boolean).join(' ')}
        {...props}
      >
        {children}
      </select>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';
