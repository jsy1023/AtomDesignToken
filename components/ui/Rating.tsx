'use client';
import React, { useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
export interface RatingProps { value?: number; defaultValue?: number; max?: number; onChange?: (value: number) => void; readOnly?: boolean; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; label?: string; name?: string; className?: string; }
export const Rating: React.FC<RatingProps> = ({ value, defaultValue, max = 5, onChange, readOnly = false, disabled = false, size = 'md', label, name, className = '' }) => {
  // Uncontrolled when value is omitted, so a generated screen's stars
  // respond without parent state; readOnly/disabled stay display-only.
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const select = (next: number) => {
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  const inert = readOnly || disabled || (value !== undefined && !onChange);
  const groupRef = useRef<HTMLSpanElement>(null);
  // One normalized contract for fill, checked state, tab stop and the
  // visible score. A fractional average (3.5) used to fill 4 stars with
  // none checked and — because the tab stop derived from value - 1 —
  // no tabbable star at all, so keyboard users could not enter the
  // group. Out-of-range/NaN values showed "7/5" or "NaN/5", and a
  // non-positive max rendered an empty radiogroup.
  const safeMax = Number.isFinite(max) && max >= 1 ? Math.floor(max) : 5;
  const safeValue = Number.isFinite(currentValue) ? Math.min(safeMax, Math.max(0, currentValue as number)) : 0;
  const checked = Math.round(safeValue);
  // Radiogroup pattern: one tab stop (the checked star, else the first),
  // arrows/Home/End move focus and selection together.
  const tabbable = checked >= 1 ? checked - 1 : 0;
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (inert) return;
    const next = nextEnabledNavIndex(e.key, index, Array.from({ length: safeMax }, () => false));
    if (next === null) return;
    e.preventDefault();
    select(next + 1);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <span className={`atom-rating-wrap ${className}`}>
      {name && <input type="hidden" name={name} value={safeValue} />}
      <span ref={groupRef} className={`atom-rating atom-rating-${size}`} role="radiogroup" aria-label={label ?? '평점'} aria-readonly={readOnly || undefined}>
        {Array.from({ length: safeMax }, (_, i) => (
          <button key={i} type="button" role="radio" aria-checked={checked === i + 1} aria-label={`${safeMax}점 만점에 ${i + 1}점`}
            disabled={inert} tabIndex={inert || i !== tabbable ? -1 : 0}
            className={`atom-rating-star ${i < checked ? 'atom-rating-filled' : ''}`}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => select(i + 1)}>★</button>
        ))}
      </span>
      {label && <span className="atom-rating-label">{label} {safeValue}/{safeMax}</span>}
    </span>
  );
};
