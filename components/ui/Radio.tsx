'use client';
import React, { useId, useRef, useState } from 'react';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends DataAttrs {
  /** Anchor id on the radiogroup (external label / error-summary link). */
  id?: string;
  name?: string;
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  value?: string;
  defaultValue?: string;
  options: RadioOption[];
  onChange?: (val: string) => void;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Validation message shown under the group; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the group when there is no error. */
  helperText?: string;
  /** Required choice: native required on the radios (group validation) + aria-required. */
  required?: boolean;
  /** Read-only confirmation choice: radios stay focusable and the checked
      value submits, but click/arrow keys cannot move the selection.
      Unlike disabled. */
  readOnly?: boolean;
  /** Focus the tabbable radio (checked, else first enabled) on mount. */
  autoFocus?: boolean;
  className?: string;
  /** Fires when focus enters the control (for touched/focus styling). */
  onFocus?: () => void;
  /** Fires when focus leaves the whole control — validate on blur here. */
  onBlur?: () => void;
}

// Ref forwards to the tabbable radio (checked, else first enabled) so
// focus-first-error lands where Tab would.
export const RadioGroup = React.forwardRef<HTMLInputElement, RadioGroupProps>(function RadioGroup({
  id,
  name,
  form,
  value,
  defaultValue,
  options,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  error,
  helperText,
  required,
  readOnly,
  autoFocus,
  className = '',
  onFocus,
  onBlur,
  ...rest
}, ref) {
  // Without a unique name, two groups on one page form a single native
  // radio group: arrow keys traverse both and form data merges.
  const generatedName = `atom-radio-group-${useId().replace(/:/g, '')}`;
  const groupName = name ?? generatedName;
  // Uncontrolled when value is omitted: checked={value === opt.value} is
  // always boolean, so without internal state clicks never stick.
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const messageId = error || helperText ? `${id ?? generatedName}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const rootRef = useRef<HTMLDivElement>(null);
  useFormReset(rootRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
  }, form);
  const checkedIndex = options.findIndex((opt) => opt.value === currentValue && !disabled && !opt.disabled);
  const tabbable = checkedIndex >= 0 ? checkedIndex : options.findIndex((opt) => !disabled && !opt.disabled);
  const select = (next: string) => {
    if (readOnly) return;
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  // Native radio arrows move focus AND selection together; readOnly keeps
  // the focus walk but never the selection change.
  const onRadioKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (!readOnly) return;
    if (e.key === ' ') { e.preventDefault(); return; }
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1
      : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const radios = rootRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    if (!radios) return;
    for (let step = 1; step <= options.length; step += 1) {
      const next = (index + dir * step + options.length) % options.length;
      if (!disabled && !options[next].disabled) { radios[next]?.focus(); break; }
    }
  };

  return (
    <div
      ref={rootRef}
      id={id}
      className={`atom-radio-group ${className}`}
      role="radiogroup"
      {...pickDataAttrs(rest)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-invalid={error ? true : undefined}
      aria-required={required || undefined}
      aria-readonly={readOnly || undefined}
      aria-describedby={describedBy}
      {...fieldFocusHandlers(onFocus, onBlur)}
    >
      {options.map((opt, i) => {
        const optionDisabled = disabled || opt.disabled;
        return (
          <label
            key={opt.value}
            className={`atom-radio-label${optionDisabled ? ' atom-radio-label-disabled' : ''}`}
          >
            <input
              ref={i === tabbable ? ref : undefined}
              type="radio"
              name={groupName}
              form={form}
              value={opt.value}
              checked={currentValue === opt.value}
              disabled={optionDisabled}
              autoFocus={autoFocus && i === tabbable}
              required={required}
              aria-readonly={readOnly || undefined}
              onClick={(e) => { if (readOnly) e.preventDefault(); }}
              onKeyDown={(e) => onRadioKeyDown(e, i)}
              onChange={() => select(opt.value)}
              className="atom-radio"
            />
            <div className="atom-radio-text">
              <span className="atom-radio-title">{opt.label}</span>
              {opt.description && <span className="atom-radio-description">{opt.description}</span>}
            </div>
          </label>
        );
      })}
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
    </div>
  );
});
RadioGroup.displayName = 'RadioGroup';
