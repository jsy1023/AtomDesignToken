'use client';

import React, { useId, useState } from 'react';

export interface SliderProps {
  /** Controlled value. Omit for uncontrolled use (see defaultValue). */
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (val: number) => void;
  /** Visible label, associated with the input via htmlFor. */
  label?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Validation message shown under the slider; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the slider when there is no error. */
  helperText?: string;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
  id,
  name,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  error,
  helperText,
  className = '',
}) => {
  const generatedId = useId();
  const inputId = id ?? (label || error || helperText ? generatedId : undefined);
  const messageId = error || helperText ? `${inputId}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  // A controlled value outside min..max (or NaN) leaves the thumb clamped
  // by the browser while the attribute says something else; render the
  // clamped value so what is shown is what the form holds.
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max >= safeMin ? max : safeMin;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const safeValue = Number.isFinite(currentValue)
    ? Math.min(safeMax, Math.max(safeMin, currentValue as number))
    : safeMin;

  return (
    <div className={`atom-slider${label ? ' atom-slider-labeled' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="atom-field-label">
          {label}
        </label>
      )}
      <input
        type="range"
        id={inputId}
        name={name}
        min={safeMin}
        max={safeMax}
        step={safeStep}
        value={safeValue}
        disabled={disabled}
        onChange={(e) => { const next = Number(e.target.value); if (value === undefined) setUncontrolledValue(next); onChange?.(next); }}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="atom-slider-input"
      />
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
    </div>
  );
};
