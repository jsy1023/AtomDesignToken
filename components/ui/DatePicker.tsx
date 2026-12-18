'use client';
import React from 'react';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
export interface DatePickerProps extends DataAttrs { value?: string; defaultValue?: string; onChange?: (value: string) => void; label?: string; id?: string; 'aria-label'?: string; 'aria-describedby'?: string; disabled?: boolean; /** Read-only confirmation value: focusable and submitted, but the date cannot change. */ readOnly?: boolean; /** Focus on mount, like native autoFocus. Ignored while disabled. */ autoFocus?: boolean; /** Browser autofill hint, e.g. 'bday' for a birth-date field. Unset by default. */ autoComplete?: string; min?: string; max?: string; name?: string; /** Id of the form this control submits with from outside the <form> element, like native form. */ form?: string; required?: boolean; error?: string; helperText?: string; className?: string; /** Fires when focus enters the field. */ onFocus?: () => void; /** Fires when focus leaves the field — validate on blur here. */ onBlur?: () => void; }
// Ref forwards to the date input (focus-first-error contract).
export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker({ value, defaultValue, onChange, label, id, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy, disabled, readOnly, autoFocus, autoComplete, min, max, name, form, required, error, helperText, className = '', onFocus, onBlur, ...rest }, ref) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error || helperText);
  const describedBy = [ariaDescribedBy, hasMessage ? messageId : undefined].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`atom-date-picker ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {label && <label htmlFor={inputId} className="atom-date-picker-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
      <input ref={ref} type="date" id={inputId} {...pickDataAttrs(rest)} className={`atom-date-picker-input${error ? ' atom-date-picker-error' : ''}`} value={value} defaultValue={defaultValue} disabled={disabled} autoFocus={autoFocus && !disabled} autoComplete={autoComplete} readOnly={readOnly} aria-readonly={readOnly || undefined}
        min={min} max={max} name={name} form={form} required={required} aria-label={ariaLabel} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => { if (!readOnly) onChange?.(e.target.value); }} />
      {hasMessage && <span id={messageId} className={error ? 'atom-field-error' : 'atom-field-helper'} role={error ? 'alert' : undefined}>{error ?? helperText}</span>}
    </div>
  );
});
DatePicker.displayName = 'DatePicker';
