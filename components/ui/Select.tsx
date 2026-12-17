'use client';
import React, { useState, useRef, useEffect, useId } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  /** Controlled value. Omit for uncontrolled use (see defaultValue). */
  value?: string;
  /** Initial value when uncontrolled: picking updates the trigger itself,
      so generated screens without a parent state still work. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Form field name: the current value rides a hidden input on submit. */
  name?: string;
  /** Trigger id, for an external <label htmlFor>. */
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Visible label above the trigger; also the trigger's accessible name.
      Without it (or aria-label) screen readers announce only the selected
      value, so two selects in one form are indistinguishable. */
  label?: string;
  /** Accessible name when no visible label is shown. */
  'aria-label'?: string;
  /** Validation message shown under the trigger; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the trigger when there is no error. */
  helperText?: string;
  'aria-describedby'?: string;
}

export const Select: React.FC<SelectProps> = ({
  options,
  value,
  defaultValue,
  onChange,
  name,
  id,
  placeholder = '선택하세요',
  disabled,
  className = '',
  label,
  'aria-label': ariaLabel,
  error,
  helperText,
  'aria-describedby': ariaDescribedBy,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  // Unique per instance so aria-controls/activedescendant never point at
  // another Select's listbox when several are on one page.
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-select-listbox-${uid}`;
  const labelId = `atom-select-label-${uid}`;
  const messageId = error || helperText ? `atom-select-${uid}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const selectedOption = options.find((opt) => opt.value === currentValue);
  const disabledFlags = options.map((o) => Boolean(o.disabled));

  const openList = () => {
    if (disabled) return;
    setIsOpen(true);
    const selectedIndex = options.findIndex((o) => o.value === currentValue && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : nextEnabledNavIndex('Home', -1, disabledFlags) ?? -1);
  };
  const closeList = () => { setIsOpen(false); setActive(-1); };
  const pick = (opt: SelectOption) => {
    if (opt.disabled) return;
    if (value === undefined) setUncontrolledValue(opt.value);
    onChange?.(opt.value);
    closeList();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeList();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`atom-select ${label || error || helperText ? 'atom-field' : ''} ${className}`}>
      {label && (
        <span id={labelId} className="atom-field-label">
          {label}
        </span>
      )}
      {name && <input type="hidden" name={name} value={currentValue ?? ''} />}
      <button
        type="button"
        id={id}
        className={`atom-select-trigger${error ? ' atom-field-invalid' : ''}`}
        disabled={disabled}
        onClick={() => (isOpen ? closeList() : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            if (!isOpen) { openList(); return; }
            const next = nextEnabledNavIndex(e.key, active, disabledFlags);
            if (next !== null) setActive(next);
          } else if ((e.key === 'Enter' || e.key === ' ') && isOpen && active >= 0 && options[active]) {
            e.preventDefault();
            pick(options[active]);
          } else if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            closeList();
          } else if (e.key === 'Tab' && isOpen) {
            closeList();
          }
        }}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? labelId : undefined}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={isOpen && active >= 0 && options[active] ? optionId(active) : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      >
        <span>{selectedOption ? selectedOption.label : placeholder}</span>
        <span className="atom-select-arrow" aria-hidden="true" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>
          ▼
        </span>
      </button>
      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}
      {isOpen && (
        <ul className="atom-select-menu" role="listbox" id={listboxId}>
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={optionId(i)}
              className={`atom-select-option${i === active ? ' atom-select-option-active' : ''}`}
              role="option"
              aria-selected={opt.value === currentValue}
              aria-disabled={opt.disabled || undefined}
              onMouseEnter={() => { if (!opt.disabled) setActive(i); }}
              onClick={() => pick(opt)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={['atom-native-select', className].filter(Boolean).join(' ')}
        {...props}
      >
        {children}
      </select>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';
