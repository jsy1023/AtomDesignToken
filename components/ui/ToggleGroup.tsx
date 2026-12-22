'use client';
import React, { useId, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';
export interface ToggleGroupOption { value: string; label: string; disabled?: boolean; }
export interface ToggleGroupProps extends DataAttrs { /** Anchor id on the radiogroup (external label / error-summary link). */ id?: string; options: ToggleGroupOption[]; value?: string; defaultValue?: string; onChange?: (value: string) => void; disabled?: boolean; size?: 'sm' | 'md'; label?: string; /** Accessible name for the radiogroup when it differs from the visible label (or there is none). */ 'aria-label'?: string; name?: string; /** Id of the form this control submits with from outside the <form> element, like native form. */ form?: string; className?: string; 'aria-describedby'?: string; /** Validation message shown under the group; marks it aria-invalid. */ error?: string; /** Hint shown under the group when there is no error. */ helperText?: string; /** Required choice: group aria-required. */ required?: boolean; /** Focus the tabbable option (checked, else first enabled) on mount. */ autoFocus?: boolean; /** Read-only confirmation choice: focusable and submitted, arrows move focus only, selection cannot change. Unlike disabled. */ readOnly?: boolean; /** Fires when focus enters the group. */ onFocus?: () => void; /** Fires when focus leaves the whole group — validate on blur here. */ onBlur?: () => void; /** Internal strings language. Default 'ko'. */ locale?: AtomLocale; /** Show a clear (×) button while a segment is selected, back to no selection (filter bars). */ clearable?: boolean; /** Fires after clearing via the clear button (onChange('') also fires). */ onClear?: () => void; }
// Ref forwards to the tabbable option button (focus-first-error contract).
export const ToggleGroup = React.forwardRef<HTMLButtonElement, ToggleGroupProps>(function ToggleGroup({ id, options, value, defaultValue, onChange, disabled = false, size = 'md', label, 'aria-label': ariaLabel, name, form, className = '', 'aria-describedby': ariaDescribedBy, error, helperText, required, autoFocus, readOnly, onFocus, onBlur, locale, clearable, onClear, ...rest }, ref) {
  const groupRef = useRef<HTMLDivElement>(null);
  // Unconditional: a conditional useId changes the hook count when an
  // error appears after validation and React unmounts the form.
  const uid = useId().replace(/:/g, '');
  const messageId = error || helperText ? `${id ?? `atom-toggle-group-${uid}`}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  // Uncontrolled when value is omitted: a generated screen with no parent
  // state must still respond to clicks (same contract as Switch).
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const select = (next: string) => {
    if (readOnly) return;
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  const clearSelection = () => {
    if (readOnly || disabled) return;
    if (value === undefined) setUncontrolledValue(undefined);
    onChange?.('');
    onClear?.();
  };
  useFormReset(groupRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
  }, form);
  const disabledFlags = options.map((opt) => disabled || !!opt.disabled);
  // Radiogroup pattern: one tab stop (checked option, else first enabled),
  // arrows/Home/End move focus and selection together, skipping disabled.
  const checked = options.findIndex((opt) => opt.value === currentValue);
  const tabbable = checked >= 0 && !disabledFlags[checked] ? checked : disabledFlags.findIndex((d) => !d);
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const next = nextEnabledNavIndex(e.key, index, disabledFlags);
    if (next === null) return;
    e.preventDefault();
    // readOnly: arrows walk focus for inspection, selection stays put.
    if (!readOnly) select(options[next].value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  const group = (
    <div ref={groupRef} id={id} className={`atom-toggle-group atom-toggle-group-${size} ${className}`} role="radiogroup" {...pickDataAttrs(rest)} aria-label={ariaLabel ?? label} aria-invalid={error ? true : undefined} aria-required={required || undefined} aria-readonly={readOnly || undefined} aria-describedby={describedBy} {...fieldFocusHandlers(onFocus, onBlur)}>
      {name && <input type="hidden" name={name} form={form} value={currentValue ?? ''} />}
      {options.map((opt, i) => (
        <button key={opt.value} ref={i === tabbable ? ref : undefined} type="button" role="radio" aria-checked={currentValue === opt.value}
          disabled={disabled || opt.disabled}
          autoFocus={autoFocus && i === tabbable}
          tabIndex={i === tabbable ? 0 : -1}
          className={`atom-toggle-group-item ${currentValue === opt.value ? 'atom-toggle-group-active' : ''}`}
          onKeyDown={(e) => onKeyDown(e, i)}
          onClick={() => select(opt.value)}>{opt.label}</button>
      ))}
      {clearable && currentValue && !disabled && !readOnly && (
        <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearSelection} onClick={clearSelection}><span aria-hidden="true">×</span></button>
      )}
    </div>
  );
  if (!error && !helperText) return group;
  return (
    <div className="atom-toggle-group-wrap">
      {group}
      {error ? <span id={messageId} className="atom-field-error">{error}</span> : <span id={messageId} className="atom-field-help">{helperText}</span>}
    </div>
  );
});
ToggleGroup.displayName = 'ToggleGroup';
