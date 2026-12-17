'use client';
import React from 'react';
export interface DatePickerProps { value?: string; onChange?: (value: string) => void; label?: string; disabled?: boolean; min?: string; max?: string; name?: string; required?: boolean; error?: string; helperText?: string; className?: string; }
export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, label, disabled, min, max, name, required, error, helperText, className = '' }) => {
  const messageId = React.useId();
  const hasMessage = Boolean(error || helperText);
  return (
    <label className={`atom-date-picker ${className}`}>
      {label && <span className="atom-date-picker-label">{label}{required ? ' *' : ''}</span>}
      <input type="date" className={`atom-date-picker-input${error ? ' atom-date-picker-error' : ''}`} value={value} disabled={disabled}
        min={min} max={max} name={name} required={required} aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        onChange={(e) => onChange?.(e.target.value)} />
      {hasMessage && <span id={messageId} className={error ? 'atom-field-error' : 'atom-field-helper'} role={error ? 'alert' : undefined}>{error ?? helperText}</span>}
    </label>
  );
};
