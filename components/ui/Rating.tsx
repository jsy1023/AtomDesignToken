'use client';
import React, { useRef } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
export interface RatingProps { value: number; max?: number; onChange?: (value: number) => void; readOnly?: boolean; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; label?: string; className?: string; }
export const Rating: React.FC<RatingProps> = ({ value, max = 5, onChange, readOnly = false, disabled = false, size = 'md', label, className = '' }) => {
  const inert = readOnly || disabled || !onChange;
  const groupRef = useRef<HTMLSpanElement>(null);
  // Radiogroup pattern: one tab stop (the checked star, else the first),
  // arrows/Home/End move focus and selection together.
  const tabbable = value >= 1 && value <= max ? value - 1 : 0;
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (inert) return;
    const next = nextEnabledNavIndex(e.key, index, Array.from({ length: max }, () => false));
    if (next === null) return;
    e.preventDefault();
    onChange?.(next + 1);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <span className={`atom-rating-wrap ${className}`}>
      <span ref={groupRef} className={`atom-rating atom-rating-${size}`} role="radiogroup" aria-label={label ?? 'rating'} aria-readonly={readOnly || undefined}>
        {Array.from({ length: max }, (_, i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i + 1} aria-label={`${i + 1}`}
            disabled={inert} tabIndex={inert || i !== tabbable ? -1 : 0}
            className={`atom-rating-star ${i < value ? 'atom-rating-filled' : ''}`}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => onChange?.(i + 1)}>★</button>
        ))}
      </span>
      {label && <span className="atom-rating-label">{label} {value}/{max}</span>}
    </span>
  );
};
