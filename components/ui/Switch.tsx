'use client';

import React from 'react';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Accessible name. A switch has no text content, so without this (or aria-labelledby) screen readers announce an unnamed switch. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onCheckedChange,
  disabled = false,
  className = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={`atom-switch ${checked ? 'atom-switch-checked' : 'atom-switch-unchecked'} ${className}`}
    >
      <span
        className={`atom-switch-thumb ${checked ? 'atom-switch-thumb-checked' : 'atom-switch-thumb-unchecked'}`}
      />
    </button>
  );
};
