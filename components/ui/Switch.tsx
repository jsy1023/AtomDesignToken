'use client';

import React, { useId, useState } from 'react';

export interface SwitchProps {
  /** Controlled state. Omit for uncontrolled use (see defaultChecked). */
  checked?: boolean;
  /** Initial state for uncontrolled use; clicking toggles it. */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Form field name: checked state rides a hidden input ("true"/"false") on submit. */
  name?: string;
  /** Visible label next to the switch; also its accessible name. */
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Accessible name when there is no visible label. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  defaultChecked = false,
  onCheckedChange,
  name,
  label,
  disabled = false,
  className = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}) => {
  // Uncontrolled switches own their state. `checked` used to be required,
  // so generated screens emitted checked={false} with no handler and the
  // switch could never turn on.
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const isChecked = checked ?? uncontrolledChecked;
  const labelId = useId();

  const toggle = () => {
    if (disabled) return;
    const next = !isChecked;
    if (checked === undefined) setUncontrolledChecked(next);
    onCheckedChange?.(next);
  };

  const control = (
    <>
    {name && <input type="hidden" name={name} value={String(isChecked)} />}
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={isChecked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (label && !ariaLabel ? labelId : undefined)}
      disabled={disabled}
      onClick={toggle}
      className={`atom-switch ${isChecked ? 'atom-switch-checked' : 'atom-switch-unchecked'} ${className}`}
    >
      <span
        className={`atom-switch-thumb ${isChecked ? 'atom-switch-thumb-checked' : 'atom-switch-thumb-unchecked'}`}
      />
    </button>
    </>
  );

  if (!label) return control;

  return (
    <span className="atom-switch-row">
      {control}
      <span
        id={labelId}
        className={`atom-switch-label${disabled ? ' atom-switch-label-disabled' : ''}`}
        onClick={toggle}
      >
        {label}
      </span>
    </span>
  );
};
