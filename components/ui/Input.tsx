'use client';

import React from 'react';
import { useFormReset } from './formReset';
import { atomLabels, type AtomLocale } from './labels';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  variable?: string;
  /** Registered variant (manifest): pill-search is the filled pill search field. Wins over `variable` for the variant class. */
  variant?: 'standard' | 'pill-search';
  status?: ComponentInteractiveStatus;
  componentType?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** One-click clear (×) button inside the field while it has a value.
   *  Text-like types only; hidden while disabled/readOnly. */
  clearable?: boolean;
  /** Show/hide button for type="password" fields. */
  passwordToggle?: boolean;
  /** Character limit; text-like types show an "n / max" counter linked
   *  via aria-describedby (same pattern as Textarea). */
  maxLength?: number;
  /** Called after the clear button empties the field. */
  onClear?: () => void;
  locale?: AtomLocale;
}

// Types whose value is free text the clear button can empty. File,
// checkbox, range etc. keep their native affordances.
const CLEARABLE_TYPES = new Set([
  'text', 'search', 'email', 'url', 'tel', 'password', 'number',
]);

// Types where maxLength actually limits typed characters; the counter
// only makes sense there (number/checkbox/date ignore maxLength).
const COUNTER_TYPES = new Set([
  'text', 'search', 'email', 'url', 'tel', 'password',
]);

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, variable = 'standard', variant, status = 'default', componentType, leftIcon, rightIcon, clearable = false, passwordToggle = false, onClear, locale = 'ko', className = '', id, type = 'text', value, defaultValue, onChange, disabled, required, readOnly, maxLength, style, form, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    // Unconditional: a conditional useId changes the hook count when the
    // id prop appears/disappears between renders and React unmounts the form.
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const isActuallyDisabled = disabled || status === 'disabled' || status === 'loading';
    const messageId = error || helperText ? `${inputId}-message` : undefined;
    const showCounter = maxLength != null && COUNTER_TYPES.has(type);
    const counterId = showCounter ? `${inputId}-counter` : undefined;
    const describedBy = [ariaDescribedBy, messageId, counterId].filter(Boolean).join(' ') || undefined;
    const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';
    const labels = atomLabels(locale);

    const innerRef = React.useRef<HTMLInputElement | null>(null);
    const setRef = React.useCallback((node: HTMLInputElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
    }, [ref]);

    // The clear button needs to know whether a value exists. Controlled
    // fields read the prop; uncontrolled fields mirror typing into state
    // (the DOM input stays the source of truth for submission).
    const [uncontrolledValue, setUncontrolledValue] = React.useState(
      defaultValue == null ? '' : String(defaultValue),
    );
    const currentValue = value != null ? String(value) : uncontrolledValue;
    const [passwordVisible, setPasswordVisible] = React.useState(false);

    // A form reset restores the native value to defaultValue; mirror it
    // so the clear button does not linger over the restored text, and
    // never leave a password revealed across a reset.
    useFormReset(innerRef, () => {
      if (value == null) {
        setUncontrolledValue(defaultValue == null ? '' : String(defaultValue));
      }
      setPasswordVisible(false);
    }, form);

    const showClear = clearable && CLEARABLE_TYPES.has(type)
      && currentValue.length > 0 && !isActuallyDisabled && !readOnly;
    const showPasswordToggle = passwordToggle && type === 'password' && !isActuallyDisabled;
    const actionCount = (showClear ? 1 : 0) + (showPasswordToggle ? 1 : 0);
    const effectiveType = showPasswordToggle && passwordVisible ? 'text' : type;

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (value == null) setUncontrolledValue(event.target.value);
      onChange?.(event);
    };

    const handleClear = () => {
      const node = innerRef.current;
      if (node) {
        // Go through the native setter + input event so controlled
        // parents see the same change a keystroke would produce.
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value',
        )?.set;
        setter?.call(node, '');
        node.dispatchEvent(new Event('input', { bubbles: true }));
        node.focus();
      }
      if (value == null) setUncontrolledValue('');
      onClear?.();
    };

    const plMatch = className.match(/\bpl-([0-9]+)\b/);
    const prMatch = className.match(/\bpr-([0-9]+)\b/);
    const computedPaddingInlineStart = leftIcon ? '2.25rem' : plMatch ? `${Number(plMatch[1]) * 0.25}rem` : undefined;
    const trailingSlots = actionCount + (rightIcon ? 1 : 0);
    const computedPaddingInlineEnd = trailingSlots > 0
      ? `${trailingSlots * 2.25}rem`
      : prMatch ? `${Number(prMatch[1]) * 0.25}rem` : undefined;

    return (
      <div className="atom-field">
        {label && (
          <label htmlFor={inputId} className="atom-field-label">
            {label}{required ? <span aria-hidden="true"> *</span> : null}
          </label>
        )}
        <div className="atom-field-wrap">
          {leftIcon && (
            <div className="atom-field-icon atom-field-icon-left">
              {leftIcon}
            </div>
          )}
          <input
            ref={setRef}
            id={inputId}
            type={effectiveType}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            form={form}
            data-component="input"
            data-variable={variable}
            data-status={status}
            data-type={componentType}
            disabled={isActuallyDisabled}
            readOnly={readOnly}
            maxLength={maxLength}
            aria-readonly={readOnly || undefined}
            required={required}
            aria-required={required || undefined}
            aria-disabled={isActuallyDisabled}
            aria-invalid={!!error || variable === 'error'}
            aria-describedby={describedBy}
            style={{
              ...(computedPaddingInlineStart ? { paddingInlineStart: computedPaddingInlineStart } : {}),
              ...(computedPaddingInlineEnd ? { paddingInlineEnd: computedPaddingInlineEnd } : {}),
              ...style,
            }}
            className={`atom-input ${error ? 'atom-input-error' : ''} atom-input--${variant ?? variable}${componentType ? ` atom-input--${componentType}` : ''} ${statusClass} ${className}`}
            {...props}
          />
          {rightIcon && (
            <div
              className="atom-field-icon atom-field-icon-right"
              style={actionCount > 0 ? { insetInlineEnd: `${actionCount * 2.25}rem` } : undefined}
            >
              {rightIcon}
            </div>
          )}
          {actionCount > 0 && (
            <div className="atom-field-actions">
              {showClear && (
                <button
                  type="button"
                  className="atom-field-action"
                  aria-label={labels.clearInput}
                  onClick={handleClear}
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
              {showPasswordToggle && (
                <button
                  type="button"
                  className="atom-field-action"
                  aria-label={passwordVisible ? labels.hidePassword : labels.showPassword}
                  aria-pressed={passwordVisible}
                  aria-controls={inputId}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  <span aria-hidden="true">{passwordVisible ? '◉' : '◎'}</span>
                </button>
              )}
            </div>
          )}
        </div>
        {error ? (
          <span id={messageId} className="atom-field-error">{error}</span>
        ) : helperText ? (
          <span id={messageId} className="atom-field-help">{helperText}</span>
        ) : null}
        {showCounter && (
          <div id={counterId} className="atom-input-counter">
            {labels.charCount(currentValue.length, maxLength)}
          </div>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
