'use client';

import React from 'react';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onCheckedChange,
  disabled = false,
  className = '',
  id,
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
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
