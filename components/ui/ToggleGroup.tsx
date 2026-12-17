'use client';
import React, { useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
export interface ToggleGroupOption { value: string; label: string; disabled?: boolean; }
export interface ToggleGroupProps { options: ToggleGroupOption[]; value?: string; defaultValue?: string; onChange?: (value: string) => void; disabled?: boolean; size?: 'sm' | 'md'; label?: string; name?: string; className?: string; }
export const ToggleGroup: React.FC<ToggleGroupProps> = ({ options, value, defaultValue, onChange, disabled = false, size = 'md', label, name, className = '' }) => {
  const groupRef = useRef<HTMLDivElement>(null);
  // Uncontrolled when value is omitted: a generated screen with no parent
  // state must still respond to clicks (same contract as Switch).
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const select = (next: string) => {
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  const disabledFlags = options.map((opt) => disabled || !!opt.disabled);
  // Radiogroup pattern: one tab stop (checked option, else first enabled),
  // arrows/Home/End move focus and selection together, skipping disabled.
  const checked = options.findIndex((opt) => opt.value === currentValue);
  const tabbable = checked >= 0 && !disabledFlags[checked] ? checked : disabledFlags.findIndex((d) => !d);
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const next = nextEnabledNavIndex(e.key, index, disabledFlags);
    if (next === null) return;
    e.preventDefault();
    select(options[next].value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <div ref={groupRef} className={`atom-toggle-group atom-toggle-group-${size} ${className}`} role="radiogroup" aria-label={label}>
      {name && <input type="hidden" name={name} value={currentValue ?? ''} />}
      {options.map((opt, i) => (
        <button key={opt.value} type="button" role="radio" aria-checked={currentValue === opt.value}
          disabled={disabled || opt.disabled}
          tabIndex={i === tabbable ? 0 : -1}
          className={`atom-toggle-group-item ${currentValue === opt.value ? 'atom-toggle-group-active' : ''}`}
          onKeyDown={(e) => onKeyDown(e, i)}
          onClick={() => select(opt.value)}>{opt.label}</button>
      ))}
    </div>
  );
};
