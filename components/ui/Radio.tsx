'use client';
import React, { useId, useState } from 'react';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name?: string;
  value?: string;
  defaultValue?: string;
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
  defaultValue,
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
  // Uncontrolled when value is omitted: checked={value === opt.value} is
  // always boolean, so without internal state clicks never stick.
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const select = (next: string) => {
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };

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
              checked={currentValue === opt.value}
              disabled={optionDisabled}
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
    </div>
  );
};
