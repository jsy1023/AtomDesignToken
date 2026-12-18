'use client';

import React, { useId, useRef, useState } from 'react';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface SliderProps extends DataAttrs {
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
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  disabled?: boolean;
  /** Read-only confirmation value: focusable and submitted, but drag and
      arrow keys cannot move it. Range inputs ignore native readonly, so
      changes are blocked here. Unlike disabled. */
  readOnly?: boolean;
  /** Focus this control on mount (first field of a form/dialog), like native autoFocus. Ignored while disabled. */
  autoFocus?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Validation message shown under the slider; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the slider when there is no error. */
  helperText?: string;
  className?: string;
  /** Show the current value as text beside the label (Rating already
      shows value/max; a bare thumb gives no readable number). */
  showValue?: boolean;
  /** Format the value for display and aria-valuetext, e.g. v => `${v}%`
      or a currency amount, so the unit reaches sighted and screen-reader
      users alike. Implies the aria-valuetext even without showValue. */
  formatValue?: (value: number) => string;
  /** Fires when focus enters the control (for touched/focus styling). */
  onFocus?: () => void;
  /** Fires when focus leaves the whole control — validate on blur here. */
  onBlur?: () => void;
}

// Ref forwards to the range input (focus-first-error contract).
export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(function Slider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
  id,
  name,
  form,
  disabled = false,
  readOnly = false,
  autoFocus,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  error,
  helperText,
  showValue = false,
  formatValue,
  className = '',
  onFocus,
  onBlur,
  ...rest
}, ref) {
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
  const rootRef = useRef<HTMLDivElement>(null);
  useFormReset(rootRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
  }, form);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const safeValue = Number.isFinite(currentValue)
    ? Math.min(safeMax, Math.max(safeMin, currentValue as number))
    : safeMin;

  const valueText = formatValue ? formatValue(safeValue) : String(safeValue);

  return (
    <div ref={rootRef} className={`atom-slider${label ? ' atom-slider-labeled' : ''} ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {label && (
        <span className="atom-slider-label-row">
          <label htmlFor={inputId} className="atom-field-label">
            {label}
          </label>
          {showValue && <output className="atom-slider-value" htmlFor={inputId}>{valueText}</output>}
        </span>
      )}
      <input
        ref={ref}
        type="range"
        {...pickDataAttrs(rest)}
        id={inputId}
        name={name}
        form={form}
        min={safeMin}
        max={safeMax}
        step={safeStep}
        value={safeValue}
        disabled={disabled}
        autoFocus={autoFocus && !disabled}
        aria-readonly={readOnly || undefined}
        onChange={(e) => { if (readOnly) return; const next = Number(e.target.value); if (value === undefined) setUncontrolledValue(next); onChange?.(next); }}
        onKeyDown={(e) => {
          // Value keys would fire onChange (blocked above) and fight the
          // controlled value; swallow them, keep Tab/focus keys working.
          if (readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) e.preventDefault();
        }}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-valuetext={formatValue ? valueText : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="atom-slider-input"
      />
      {!label && showValue && <output className="atom-slider-value" htmlFor={inputId}>{valueText}</output>}
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
    </div>
  );
});
Slider.displayName = 'Slider';
