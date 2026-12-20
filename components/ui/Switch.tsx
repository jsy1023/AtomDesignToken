'use client';

import React, { useId, useRef, useState } from 'react';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface SwitchProps extends DataAttrs {
  /** Controlled state. Omit for uncontrolled use (see defaultChecked). */
  checked?: boolean;
  /** Initial state for uncontrolled use; clicking toggles it. */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Form field name: checked state rides a hidden input ("true"/"false") on submit. */
  name?: string;
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  /** Visible label next to the switch; also its accessible name. */
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Accessible name when there is no visible label. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Validation message shown under the switch; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the switch when there is no error. */
  helperText?: string;
  /** Must be on (e.g. terms agreement): label gets a * marker, switch aria-required. */
  required?: boolean;
  /** Read-only confirmation state: focusable and submitted, but clicking
      (switch or label) cannot flip it. Unlike disabled. */
  readOnly?: boolean;
  /** Focus this control on mount (first field of a form/dialog), like native autoFocus. Ignored while disabled. */
  autoFocus?: boolean;
  /** Fires when focus enters the control (for touched/focus styling). */
  onFocus?: () => void;
  /** Fires when focus leaves the whole control — validate on blur here. */
  onBlur?: () => void;
  /** Registered variant (manifest): brand = primary fill, emerald = emerald fill when on. Omit for the default look. */
  variant?: 'brand' | 'emerald';
}

// Ref forwards to the switch button (focus-first-error contract).
export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  name,
  form,
  label,
  disabled = false,
  className = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  error,
  helperText,
  required,
  readOnly,
  autoFocus,
  onFocus,
  onBlur,
  variant,
  ...rest
}, ref) {
  // Uncontrolled switches own their state. `checked` used to be required,
  // so generated screens emitted checked={false} with no handler and the
  // switch could never turn on.
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const isChecked = checked ?? uncontrolledChecked;
  const labelId = useId();
  const messageId = error || helperText ? `atom-switch-${labelId.replace(/:/g, '')}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const message = error ? (
    <span id={messageId} className="atom-field-error">{error}</span>
  ) : helperText ? (
    <span id={messageId} className="atom-field-help">{helperText}</span>
  ) : null;

  const buttonRef = useRef<HTMLButtonElement>(null);
  // The internal ref anchors form-reset; merge it with the forwarded ref.
  const mergeButtonRef = (node: HTMLButtonElement | null) => {
    buttonRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
  };
  useFormReset(buttonRef, () => {
    if (checked === undefined) setUncontrolledChecked(defaultChecked);
  }, form);

  const toggle = () => {
    if (disabled || readOnly) return;
    const next = !isChecked;
    if (checked === undefined) setUncontrolledChecked(next);
    onCheckedChange?.(next);
  };

  const control = (
    <>
    {name && <input type="hidden" name={name} form={form} value={String(isChecked)} />}
    <button
      ref={mergeButtonRef}
      id={id}
      type="button"
      role="switch"
      {...pickDataAttrs(rest)}
      aria-checked={isChecked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (label && !ariaLabel ? labelId : undefined)}
      aria-invalid={error ? true : undefined}
      aria-required={required || undefined}
      aria-readonly={readOnly || undefined}
      aria-describedby={describedBy}
      disabled={disabled}
      autoFocus={autoFocus && !disabled}
      {...fieldFocusHandlers(onFocus, onBlur)}
      onClick={toggle}
      className={`atom-switch${variant ? ` atom-switch--${variant}` : ''} ${isChecked ? 'atom-switch-checked' : 'atom-switch-unchecked'} ${className}`}
    >
      <span
        className={`atom-switch-thumb ${isChecked ? 'atom-switch-thumb-checked' : 'atom-switch-thumb-unchecked'}`}
      />
    </button>
    </>
  );

  const row = !label ? control : (
    <span className="atom-switch-row">
      {control}
      <span
        id={labelId}
        className={`atom-switch-label${disabled ? ' atom-switch-label-disabled' : ''}`}
        onClick={toggle}
      >
        {label}{required ? <span aria-hidden="true"> *</span> : null}
      </span>
    </span>
  );

  if (!message) return row;
  return (
    <span className="atom-switch-group">
      {row}
      {message}
    </span>
  );
});
Switch.displayName = 'Switch';
