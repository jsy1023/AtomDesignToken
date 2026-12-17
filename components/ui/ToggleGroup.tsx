'use client';
import React, { useRef } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
export interface ToggleGroupOption { value: string; label: string; disabled?: boolean; }
export interface ToggleGroupProps { options: ToggleGroupOption[]; value?: string; onChange?: (value: string) => void; disabled?: boolean; size?: 'sm' | 'md'; label?: string; className?: string; }
export const ToggleGroup: React.FC<ToggleGroupProps> = ({ options, value, onChange, disabled = false, size = 'md', label, className = '' }) => {
  const groupRef = useRef<HTMLDivElement>(null);
  const disabledFlags = options.map((opt) => disabled || !!opt.disabled);
  // Radiogroup pattern: one tab stop (checked option, else first enabled),
  // arrows/Home/End move focus and selection together, skipping disabled.
  const checked = options.findIndex((opt) => opt.value === value);
  const tabbable = checked >= 0 && !disabledFlags[checked] ? checked : disabledFlags.findIndex((d) => !d);
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const next = nextEnabledNavIndex(e.key, index, disabledFlags);
    if (next === null) return;
    e.preventDefault();
    onChange?.(options[next].value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <div ref={groupRef} className={`atom-toggle-group atom-toggle-group-${size} ${className}`} role="radiogroup" aria-label={label}>
      {options.map((opt, i) => (
        <button key={opt.value} type="button" role="radio" aria-checked={value === opt.value}
          disabled={disabled || opt.disabled}
          tabIndex={i === tabbable ? 0 : -1}
          className={`atom-toggle-group-item ${value === opt.value ? 'atom-toggle-group-active' : ''}`}
          onKeyDown={(e) => onKeyDown(e, i)}
          onClick={() => onChange?.(opt.value)}>{opt.label}</button>
      ))}
    </div>
  );
};
