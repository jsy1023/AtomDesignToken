import React, { useId } from 'react';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name?: string;
  value?: string;
  options: RadioOption[];
  onChange?: (val: string) => void;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  options,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className = '',
}) => {
  // Without a unique name, two groups on one page form a single native
  // radio group: arrow keys traverse both and form data merges.
  const generatedName = `atom-radio-group-${useId().replace(/:/g, '')}`;
  const groupName = name ?? generatedName;

  return (
    <div
      className={`atom-radio-group ${className}`}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      {options.map((opt) => {
        const optionDisabled = disabled || opt.disabled;
        return (
          <label
            key={opt.value}
            className={`atom-radio-label${optionDisabled ? ' atom-radio-label-disabled' : ''}`}
          >
            <input
              type="radio"
              name={groupName}
              value={opt.value}
              checked={value === opt.value}
              disabled={optionDisabled}
              onChange={() => onChange?.(opt.value)}
              className="atom-radio"
            />
            <div className="atom-radio-text">
              <span className="atom-radio-title">{opt.label}</span>
              {opt.description && <span className="atom-radio-description">{opt.description}</span>}
            </div>
          </label>
        );
      })}
    </div>
  );
};
