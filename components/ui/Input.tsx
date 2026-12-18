import React from 'react';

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
  status?: ComponentInteractiveStatus;
  componentType?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, variable = 'standard', status = 'default', componentType, leftIcon, rightIcon, className = '', id, disabled, required, readOnly, style, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    // Unconditional: a conditional useId changes the hook count when the
    // id prop appears/disappears between renders and React unmounts the form.
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const isActuallyDisabled = disabled || status === 'disabled' || status === 'loading';
    const messageId = error || helperText ? `${inputId}-message` : undefined;
    const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
    const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';

    const plMatch = className.match(/\bpl-([0-9]+)\b/);
    const prMatch = className.match(/\bpr-([0-9]+)\b/);
    const computedPaddingInlineStart = leftIcon ? '2.25rem' : plMatch ? `${Number(plMatch[1]) * 0.25}rem` : undefined;
    const computedPaddingInlineEnd = rightIcon ? '2.25rem' : prMatch ? `${Number(prMatch[1]) * 0.25}rem` : undefined;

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
            ref={ref}
            id={inputId}
            data-component="input"
            data-variable={variable}
            data-status={status}
            data-type={componentType}
            disabled={isActuallyDisabled}
            readOnly={readOnly}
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
            className={`atom-input ${error ? 'atom-input-error' : ''} atom-input--${variable} ${statusClass} ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="atom-field-icon atom-field-icon-right">
              {rightIcon}
            </div>
          )}
        </div>
        {error ? (
          <span id={messageId} className="atom-field-error">{error}</span>
        ) : helperText ? (
          <span id={messageId} className="atom-field-help">{helperText}</span>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';
