'use client';
import React, { useId, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';
export interface RatingProps extends DataAttrs { /** Anchor id on the radiogroup (external label / error-summary link). */ id?: string; value?: number; defaultValue?: number; max?: number; onChange?: (value: number) => void; readOnly?: boolean; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; label?: string; /** Accessible name for the radiogroup when it differs from the visible label (or there is none). */ 'aria-label'?: string; name?: string; /** Id of the form this control submits with from outside the <form> element, like native form. */ form?: string; /** Internal strings language. Default 'ko'. */ locale?: AtomLocale; className?: string; 'aria-describedby'?: string; /** Validation message shown under the stars; marks the group aria-invalid. */ error?: string; /** Hint shown under the stars when there is no error. */ helperText?: string; /** Required rating: label gets a * marker, group aria-required. */ required?: boolean; /** Focus the tabbable star (checked, else first) on mount. */ autoFocus?: boolean; /** Fires when focus enters the group. */ onFocus?: () => void; /** Fires when focus leaves the whole group — validate on blur here. */ onBlur?: () => void; /** Show a clear (×) button while a rating is set, back to no rating (filter bars). */ clearable?: boolean; /** Fires after clearing via the clear button (onChange(0) also fires). */ onClear?: () => void; }
// Ref forwards to the tabbable star button (focus-first-error contract).
export const Rating = React.forwardRef<HTMLButtonElement, RatingProps>(function Rating({ id, value, defaultValue, max = 5, onChange, readOnly = false, disabled = false, size = 'md', label, 'aria-label': ariaLabel, name, form, locale, className = '', 'aria-describedby': ariaDescribedBy, error, helperText, required, autoFocus, onFocus, onBlur, clearable, onClear, ...rest }, ref) {
  // Uncontrolled when value is omitted, so a generated screen's stars
  // respond without parent state; readOnly/disabled stay display-only.
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const clearSelection = () => {
    if (readOnly || inert) return;
    if (value === undefined) setUncontrolledValue(undefined);
    onChange?.(0);
    onClear?.();
  };
  const select = (next: number) => {
    if (readOnly) return;
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  // readOnly is not disabled: the checked star keeps its tab stop and the
  // value submits; only changing it is blocked (select guard + focus-only
  // arrow walk below).
  const inert = disabled || (value !== undefined && !onChange);
  const groupRef = useRef<HTMLSpanElement>(null);
  useFormReset(groupRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
  }, form);
  // Unconditional: a conditional useId changes the hook count when an
  // error appears after validation and React unmounts the form.
  const uid = useId().replace(/:/g, '');
  const messageId = error || helperText ? `${id ?? `atom-rating-${uid}`}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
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
    if (!readOnly) select(next + 1);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <span className={`atom-rating-wrap ${className}`} {...fieldFocusHandlers(onFocus, onBlur)}>
      {name && <input type="hidden" name={name} form={form} value={safeValue} />}
      <span ref={groupRef} id={id} className={`atom-rating atom-rating-${size}`} role="radiogroup" {...pickDataAttrs(rest)} aria-label={ariaLabel ?? label ?? atomLabels(locale).rating} aria-readonly={readOnly || undefined} aria-invalid={error ? true : undefined} aria-required={required || undefined} aria-describedby={describedBy}>
        {Array.from({ length: safeMax }, (_, i) => (
          <button key={i} ref={i === tabbable ? ref : undefined} type="button" role="radio" aria-checked={checked === i + 1} aria-label={atomLabels(locale).ratingStar(safeMax, i + 1)}
            disabled={inert} autoFocus={autoFocus && !inert && i === tabbable} tabIndex={inert || i !== tabbable ? -1 : 0}
            className={`atom-rating-star ${i < checked ? 'atom-rating-filled' : ''}`}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => select(i + 1)}><span aria-hidden="true">★</span></button>
        ))}
      </span>
      {clearable && safeValue > 0 && !disabled && !readOnly && (
        <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearSelection} onClick={clearSelection}><span aria-hidden="true">×</span></button>
      )}
      {label && <span className="atom-rating-label">{label}{required ? <span aria-hidden="true"> *</span> : null} {safeValue}/{safeMax}</span>}
      {error ? <span id={messageId} className="atom-field-error">{error}</span> : helperText ? <span id={messageId} className="atom-field-help">{helperText}</span> : null}
    </span>
  );
});
Rating.displayName = 'Rating';
