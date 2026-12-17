import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className = '', id, disabled, checked, onChange, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;
    const descriptionId = description ? `${checkboxId}-description` : undefined;
    const errorId = error ? `${checkboxId}-error` : undefined;
    const describedBy = [ariaDescribedBy, descriptionId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="atom-checkbox-row">
        <div className="atom-checkbox-wrap">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            data-component="checkbox"
            className={["atom-checkbox", className].filter(Boolean).join(" ")}
            {...props}
          />
          <svg
            className="atom-checkbox-check"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
        {(label || description || error) && (
          <div className="atom-checkbox-text">
            {label && (
              <label
                htmlFor={checkboxId}
                className={["atom-checkbox-label", disabled ? "atom-checkbox-label-disabled" : ""].filter(Boolean).join(" ")}
              >
                {label}
              </label>
            )}
            {description && (
              <span id={descriptionId} className="atom-checkbox-description">{description}</span>
            )}
            {error && <span id={errorId} className="atom-checkbox-error">{error}</span>}
          </div>
        )}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';
