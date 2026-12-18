'use client';
import React from 'react';
import { fieldFocusHandlers } from './fieldFocus';
import { useFormReset } from './formReset';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';
export interface DatePickerProps extends DataAttrs { value?: string; defaultValue?: string; onChange?: (value: string) => void; label?: string; id?: string; 'aria-label'?: string; 'aria-describedby'?: string; disabled?: boolean; /** Read-only confirmation value: focusable and submitted, but the date cannot change. */ readOnly?: boolean; /** Focus on mount, like native autoFocus. Ignored while disabled. */ autoFocus?: boolean; /** Browser autofill hint, e.g. 'bday' for a birth-date field. Unset by default. */ autoComplete?: string; min?: string; max?: string; name?: string; /** Id of the form this control submits with from outside the <form> element, like native form. */ form?: string; required?: boolean; /** One-click clear (×) button while a date is set, back to the empty state; hidden while disabled/readOnly. */ clearable?: boolean; /** Called after the clear button empties the field. */ onClear?: () => void; /** Internal strings language. Default 'ko'. */ locale?: AtomLocale; error?: string; helperText?: string; className?: string; /** Fires when focus enters the field. */ onFocus?: () => void; /** Fires when focus leaves the field — validate on blur here. */ onBlur?: () => void; }
// Ref forwards to the date input (focus-first-error contract).
export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker({ value, defaultValue, onChange, label, id, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy, disabled, readOnly, autoFocus, autoComplete, min, max, name, form, required, clearable, onClear, locale, error, helperText, className = '', onFocus, onBlur, ...rest }, ref) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error || helperText);
  const describedBy = [ariaDescribedBy, hasMessage ? messageId : undefined].filter(Boolean).join(' ') || undefined;
  const innerRef = React.useRef<HTMLInputElement | null>(null);
  const setRef = React.useCallback((node: HTMLInputElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
  }, [ref]);
  // The clear button needs to know whether a date is set. Controlled
  // fields read the prop; uncontrolled fields mirror edits into state
  // (the DOM input stays the source of truth for submission).
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue ?? '');
  const currentValue = value !== undefined ? value : uncontrolledValue;
  useFormReset(innerRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue ?? '');
  }, form);
  const showClear = Boolean(clearable && currentValue && !disabled && !readOnly);
  const handleClear = () => {
    const node = innerRef.current;
    if (node) {
      // Go through the native setter + input event so controlled
      // parents see the same change a manual edit would produce.
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      setter?.call(node, '');
      node.dispatchEvent(new Event('input', { bubbles: true }));
      node.focus();
    }
    if (value === undefined) setUncontrolledValue('');
    onClear?.();
  };
  return (
    <div className={`atom-date-picker ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {label && <label htmlFor={inputId} className="atom-date-picker-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
      <div className="atom-field-wrap">
        <input ref={setRef} type="date" id={inputId} {...pickDataAttrs(rest)} className={`atom-date-picker-input${error ? ' atom-date-picker-error' : ''}${showClear ? ' atom-date-picker-input-clearable' : ''}`} value={value} defaultValue={defaultValue} disabled={disabled} autoFocus={autoFocus && !disabled} autoComplete={autoComplete} readOnly={readOnly} aria-readonly={readOnly || undefined}
          min={min} max={max} name={name} form={form} required={required} aria-label={ariaLabel} aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => { if (!readOnly) { if (value === undefined) setUncontrolledValue(e.target.value); onChange?.(e.target.value); } }} />
        {showClear && (
          <span className="atom-field-actions atom-date-picker-clear">
            <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearDate} onClick={handleClear}>
              <span aria-hidden="true">×</span>
            </button>
          </span>
        )}
      </div>
      {hasMessage && <span id={messageId} className={error ? 'atom-field-error' : 'atom-field-helper'} role={error ? 'alert' : undefined}>{error ?? helperText}</span>}
    </div>
  );
});
DatePicker.displayName = 'DatePicker';
