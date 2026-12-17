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
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const Select: React.FC<SelectProps> = ({
  options,
  value,
  onChange,
  placeholder = '선택하세요',
  disabled,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  // Unique per instance so aria-controls/activedescendant never point at
  // another Select's listbox when several are on one page.
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-select-listbox-${uid}`;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const selectedOption = options.find((opt) => opt.value === value);
  const disabledFlags = options.map((o) => Boolean(o.disabled));

  const openList = () => {
    if (disabled) return;
    setIsOpen(true);
    const selectedIndex = options.findIndex((o) => o.value === value && !o.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : nextEnabledNavIndex('Home', -1, disabledFlags) ?? -1);
  };
  const closeList = () => { setIsOpen(false); setActive(-1); };
  const pick = (opt: SelectOption) => {
    if (opt.disabled) return;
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
    <div ref={containerRef} className={`atom-select ${className}`}>
      <button
        type="button"
        className="atom-select-trigger"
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
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={isOpen && active >= 0 && options[active] ? optionId(active) : undefined}
      >
        <span>{selectedOption ? selectedOption.label : placeholder}</span>
        <span className="atom-select-arrow" aria-hidden="true" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>
          ▼
        </span>
      </button>
      {isOpen && (
        <ul className="atom-select-menu" role="listbox" id={listboxId}>
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={optionId(i)}
              className={`atom-select-option${i === active ? ' atom-select-option-active' : ''}`}
              role="option"
              aria-selected={opt.value === value}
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
