'use client';
import React from 'react';
export interface RatingProps { value: number; max?: number; onChange?: (value: number) => void; readOnly?: boolean; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; label?: string; className?: string; }
export const Rating: React.FC<RatingProps> = ({ value, max = 5, onChange, readOnly = false, disabled = false, size = 'md', label, className = '' }) => {
  const inert = readOnly || disabled || !onChange;
  return (
    <span className={`atom-rating-wrap ${className}`}>
      <span className={`atom-rating atom-rating-${size}`} role="radiogroup" aria-label={label ?? 'rating'} aria-readonly={readOnly || undefined}>
        {Array.from({ length: max }, (_, i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i + 1} aria-label={`${i + 1}`}
            disabled={inert} tabIndex={inert ? -1 : 0}
            className={`atom-rating-star ${i < value ? 'atom-rating-filled' : ''}`}
            onClick={() => onChange?.(i + 1)}>★</button>
        ))}
      </span>
      {label && <span className="atom-rating-label">{label} {value}/{max}</span>}
    </span>
  );
};
