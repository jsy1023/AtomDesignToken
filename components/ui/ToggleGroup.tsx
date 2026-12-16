'use client';
import React from 'react';
export interface ToggleGroupOption { value: string; label: string; disabled?: boolean; }
export interface ToggleGroupProps { options: ToggleGroupOption[]; value?: string; onChange?: (value: string) => void; disabled?: boolean; size?: 'sm' | 'md'; label?: string; className?: string; }
export const ToggleGroup: React.FC<ToggleGroupProps> = ({ options, value, onChange, disabled = false, size = 'md', label, className = '' }) => (
  <div className={`atom-toggle-group atom-toggle-group-${size} ${className}`} role="radiogroup" aria-label={label}>
    {options.map((opt) => (
      <button key={opt.value} type="button" role="radio" aria-checked={value === opt.value}
        disabled={disabled || opt.disabled}
        className={`atom-toggle-group-item ${value === opt.value ? 'atom-toggle-group-active' : ''}`}
        onClick={() => onChange?.(opt.value)}>{opt.label}</button>
    ))}
  </div>
);
