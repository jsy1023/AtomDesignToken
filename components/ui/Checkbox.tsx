import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className = '', id, disabled, checked, onChange, ...props }, ref) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;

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
              <span className="atom-checkbox-description">{description}</span>
            )}
            {error && <span className="atom-checkbox-error">{error}</span>}
          </div>
        )}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';
