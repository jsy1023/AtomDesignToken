import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  /** Hint shown under the label when there is no error. */
  helperText?: string;
  /** Mixed state for a select-all header when only some rows are
   * selected: dash instead of check, aria-checked="mixed". Native
   * indeterminate is a DOM property only, set here via ref. */
  indeterminate?: boolean;
  /** Registered variant (manifest): rounded = fully round box. Omit for the default look. */
  variant?: 'default' | 'rounded';
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, helperText, indeterminate, variant, className = '', id, disabled, checked, onChange, required, readOnly, onClick, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;
    const descriptionId = description ? `${checkboxId}-description` : undefined;
    const errorId = error ? `${checkboxId}-error` : undefined;
    const helperId = !error && helperText ? `${checkboxId}-message` : undefined;
    const describedBy = [ariaDescribedBy, descriptionId, errorId, helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="atom-checkbox-row">
        <div className="atom-checkbox-wrap">
          <input
            ref={(el) => {
              if (el) el.indeterminate = !!indeterminate;
              if (typeof ref === 'function') ref(el);
              else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = el;
            }}
            aria-checked={indeterminate ? 'mixed' : undefined}
            id={checkboxId}
            type="checkbox"
            checked={checked}
            onChange={(e) => { if (!readOnly) onChange?.(e); }}
            onClick={(e) => {
              // Native readonly does nothing on a checkbox: cancel the
              // toggle itself (label clicks included) so an uncontrolled
              // box cannot flip, while focus/submission stay intact.
              if (readOnly) e.preventDefault();
              onClick?.(e);
            }}
            readOnly={readOnly}
            aria-readonly={readOnly || undefined}
            disabled={disabled}
            required={required}
            aria-required={required || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            data-component="checkbox"
            className={["atom-checkbox", variant ? `atom-checkbox--${variant}` : "", className].filter(Boolean).join(" ")}
            {...props}
          />
          <svg
            aria-hidden="true"
            focusable="false"
            className="atom-checkbox-check"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            {indeterminate ? <path strokeLinecap="round" d="M5 12h14" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />}
          </svg>
        </div>
        {(label || description || error || helperText) && (
          <div className="atom-checkbox-text">
            {label && (
              <label
                htmlFor={checkboxId}
                className={["atom-checkbox-label", disabled ? "atom-checkbox-label-disabled" : ""].filter(Boolean).join(" ")}
              >
                {label}{required ? <span aria-hidden="true"> *</span> : null}
              </label>
            )}
            {description && (
              <span id={descriptionId} className="atom-checkbox-description">{description}</span>
            )}
            {error ? (
              <span id={errorId} className="atom-checkbox-error">{error}</span>
            ) : helperText ? (
              <span id={helperId} className="atom-field-help">{helperText}</span>
            ) : null}
          </div>
        )}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';
