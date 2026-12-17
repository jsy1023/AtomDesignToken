'use client';
import React from 'react';
export interface DatePickerProps { value?: string; defaultValue?: string; onChange?: (value: string) => void; label?: string; id?: string; 'aria-label'?: string; 'aria-describedby'?: string; disabled?: boolean; min?: string; max?: string; name?: string; required?: boolean; error?: string; helperText?: string; className?: string; }
export const DatePicker: React.FC<DatePickerProps> = ({ value, defaultValue, onChange, label, id, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy, disabled, min, max, name, required, error, helperText, className = '' }) => {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error || helperText);
  const describedBy = [ariaDescribedBy, hasMessage ? messageId : undefined].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`atom-date-picker ${className}`}>
      {label && <label htmlFor={inputId} className="atom-date-picker-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
      <input type="date" id={inputId} className={`atom-date-picker-input${error ? ' atom-date-picker-error' : ''}`} value={value} defaultValue={defaultValue} disabled={disabled}
        min={min} max={max} name={name} required={required} aria-label={ariaLabel} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange?.(e.target.value)} />
      {hasMessage && <span id={messageId} className={error ? 'atom-field-error' : 'atom-field-helper'} role={error ? 'alert' : undefined}>{error ?? helperText}</span>}
    </div>
  );
};
