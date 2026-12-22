'use client';

import React, { useState, useRef, useEffect, useMemo, useId } from 'react';
import { Search, ChevronDown, Check, X, Sparkles } from 'lucide-react';
import { Input } from './Input';
import { Badge } from './Badge';
import { useFormReset } from './formReset';
import { fieldFocusHandlers } from './fieldFocus';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';
import { nextNavIndex } from './keyboardNav';

export interface TokenOption {
  id: string; // e.g. '--atom-palette-blue-600'
  name: string; // e.g. 'Blue 600 (Brand Primary)'
  value: string; // e.g. 'var(--accent-primary)' or '8px'
  category?: 'color' | 'size' | 'spacing' | 'radius' | 'typography' | 'status' | string;
  family?: string; // e.g. 'blue', 'gray', 'emerald', 'neutral', 'status'
  description?: string;
}

export interface TokenSelectProps extends DataAttrs {
  options: TokenOption[];
  /** Controlled value (token id or value). Omit for uncontrolled use. */
  value?: string;
  /** Initial value when uncontrolled: picking updates the trigger itself,
      so screens without a parent state still show the chosen token. */
  defaultValue?: string;
  onChange?: (value: string, option?: TokenOption) => void;
  /** Form field name: the current token id rides a hidden input on submit. */
  name?: string;
  /** Id of the form this control submits with when it lives outside
      the <form> element (modal footer, sticky bar), like native form. */
  form?: string;
  placeholder?: string;
  /** Message shown when no token matches. Defaults to the locale token-empty string (with its hint). */
  emptyText?: string;
  /** Tokens are being fetched: the trigger is aria-busy and the open
      popover shows a loading row instead of the empty message, so a
      slow load is not read as "no tokens". */
  loading?: boolean;
  /** Popover row shown while loading. Defaults to the locale string. */
  loadingText?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  /** outlined/filled/subtle are the trigger styles; primary/subtle-surface are the registered variants (manifest) and map onto outlined/subtle. */
  variant?: 'outlined' | 'filled' | 'subtle' | 'primary' | 'subtle-surface';
  /** Registered type (manifest): outlined/filled/subtle trigger style;
   * same names as the variant styles, variant wins when both are set. */
  componentType?: 'outlined' | 'filled' | 'subtle';
  disabled?: boolean;
  className?: string;
  showColorSwatch?: boolean;
  showVarId?: boolean;
  showValueBadge?: boolean;
  id?: string;
  'aria-label'?: string;
  /** Validation message shown under the trigger; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the trigger when there is no error. */
  helperText?: string;
  /** Required choice: label gets a * marker and the trigger aria-required. */
  required?: boolean;
  /** Read-only confirmation value: trigger stays focusable and the token
      id still submits, but the popover never opens. Unlike disabled. */
  readOnly?: boolean;
  /** Focus this control on mount (first field of a form/dialog), like native autoFocus. Ignored while disabled. */
  autoFocus?: boolean;
  'aria-describedby'?: string;
  /** Fires when focus enters the control (for touched/focus styling). */
  onFocus?: () => void;
  /** Fires when focus leaves the whole control — validate on blur here. */
  onBlur?: () => void;
  /** Internal strings language; defaults to 'ko'. */
  locale?: AtomLocale;
  /** Show a one-click clear (×) button while a token is selected, so a
      filter can return to the empty/placeholder state. Clearing fires
      onChange('') and onClear. Hidden while empty, disabled or readOnly. */
  clearable?: boolean;
  /** Fires after the clear button empties the selection. */
  onClear?: () => void;
}

const isColorValue = (val?: string): boolean => {
  if (!val) return false;
  return (
    val.startsWith('#') ||
    val.startsWith('rgb') ||
    val.startsWith('hsl') ||
    val.includes('--atom-palette-') ||
    val.includes('--atom-color-')
  );
};

// Ref forwards to the combobox trigger (focus-first-error contract).
export const TokenSelect = React.forwardRef<HTMLDivElement, TokenSelectProps>(function TokenSelect({
  options = [],
  value,
  defaultValue,
  onChange,
  name,
  form,
  placeholder,
  emptyText,
  loading,
  loadingText,
  label,
  size = 'md',
  variant: variantProp,
  componentType,
  disabled = false,
  className = '',
  showColorSwatch = true,
  showVarId = true,
  showValueBadge = true,
  id,
  'aria-label': ariaLabel,
  error,
  helperText,
  required,
  readOnly,
  autoFocus,
  'aria-describedby': ariaDescribedBy,
  'aria-labelledby': ariaLabelledBy,
  onFocus,
  onBlur,
  locale,
  clearable,
  onClear,
  ...rest
}, ref) {
  const labels = atomLabels(locale);
  const effectivePlaceholder = placeholder ?? labels.tokenPlaceholder;
  const [isOpen, setIsOpen] = useState(false);
  // Active (highlighted) option for keyboard navigation, like
  // Select/Combobox: arrows move it, Enter picks it, and the search
  // input announces it via aria-activedescendant.
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFamily, setSelectedFamily] = useState<string>('all');
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-token-select-listbox-${uid}`;
  const optionId = (index: number) => `${listboxId}-option-${index}`;
  const labelId = `atom-token-select-label-${uid}`;
  const messageId = error || helperText ? `atom-token-select-${uid}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const pick = (opt: TokenOption) => {
    if (readOnly) return;
    if (value === undefined) setUncontrolledValue(opt.id);
    onChange?.(opt.id, opt);
    setIsOpen(false);
    // The search input unmounts with the popover; without this focus
    // drops to <body> and keyboard users lose their place.
    triggerRef.current?.focus();
  };
  const showClear = Boolean(clearable && currentValue && !disabled && !readOnly);
  const clearSelection = () => {
    if (value === undefined) setUncontrolledValue(undefined);
    onChange?.('');
    onClear?.();
    setIsOpen(false);
    // The clear button unmounts once empty; keep focus on the trigger
    // instead of dropping keyboard users on <body>.
    triggerRef.current?.focus();
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const setTriggerRef = (node: HTMLDivElement | null) => {
    triggerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
  };
  useFormReset(containerRef, () => {
    if (value === undefined) setUncontrolledValue(defaultValue);
    setIsOpen(false);
  }, form);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Find currently selected option by id or by value
  const selectedOption = useMemo(() => {
    return options.find((opt) => opt.id === currentValue || opt.value === currentValue);
  }, [options, currentValue]);

  // Extract unique families for filter chips
  const uniqueFamilies = useMemo(() => {
    const families = new Set<string>();
    options.forEach((opt) => {
      if (opt.family) families.add(opt.family);
      else if (opt.category) families.add(opt.category);
    });
    return Array.from(families);
  }, [options]);

  // Filter options by search query and family
  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return options.filter((opt) => {
      // Family filter
      if (selectedFamily !== 'all') {
        const matchesFamily = opt.family === selectedFamily || opt.category === selectedFamily;
        if (!matchesFamily) return false;
      }
      // Query filter
      if (!q) return true;
      const matchName = opt.name.toLowerCase().includes(q);
      const matchId = opt.id.toLowerCase().includes(q);
      const matchVal = opt.value.toLowerCase().includes(q);
      const matchFamily = opt.family?.toLowerCase().includes(q);
      return matchName || matchId || matchVal || matchFamily;
    });
  }, [options, searchQuery, selectedFamily]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Auto focus search input when opened
  useEffect(() => {
    if (isOpen) {
      const selectedIndex = options.findIndex(
        (opt) => opt.id === currentValue || opt.value === currentValue,
      );
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : options.length > 0 ? 0 : -1);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
      setSelectedFamily('all');
    }
  }, [isOpen]);

  // Keep the keyboard-active option visible in the scrolling list.
  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
    }
    // optionId is derived from the stable uid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeIndex]);

  // Escape closes from anywhere inside and returns focus to the trigger,
  // so keyboard users are not dropped on <body> when the popover unmounts.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  // The trigger is a div combobox: without this, Enter/Space/Arrow keys on
  // the focused trigger did nothing and only a mouse click could open it
  // (Select/Combobox already open from the keyboard).
  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || readOnly) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      else if (e.key === 'Enter' || e.key === ' ') setIsOpen(false);
      else searchInputRef.current?.focus();
    }
  };

  // Enter picks the active match only while typing in the search box; a
  // container-level handler also fired on the family chips / clear button.
  // Arrow/Home/End move the active option (wrapping), like Select.
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      const next = nextNavIndex(e.key, activeIndex, filteredOptions.length);
      if (next !== null) {
        e.preventDefault();
        setActiveIndex(next);
      }
    } else if (e.key === 'Enter' && filteredOptions[activeIndex]) {
      e.preventDefault();
      pick(filteredOptions[activeIndex]);
    }
  };

  // role="button" chips/clear are focusable but had no key activation.
  const activateOnKey = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  // Size specific metrics
  const variant = variantProp ?? componentType ?? 'outlined';
  const sizeClasses = {
    sm: 'atom-u-h-7 atom-u-text-xs atom-u-px-2 atom-u-py-1',
    md: 'atom-u-h-8 atom-u-text-xs atom-u-px-2-5 atom-u-py-1-5',
    lg: 'atom-u-h-10 atom-u-text-sm atom-u-px-3 atom-u-py-2',
  }[size];

  // Variant specific styling
  const variantClasses = {
    outlined: 'atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-hover-border-border-strong',
    filled: 'atom-u-border atom-u-border-transparent atom-u-bg-bg-secondary-80 atom-u-hover-bg-bg-secondary',
    subtle: 'atom-u-border atom-u-border-transparent atom-u-bg-transparent atom-u-hover-bg-bg-secondary-60',
    primary: 'atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-hover-border-border-strong',
    'subtle-surface': 'atom-u-border atom-u-border-transparent atom-u-bg-transparent atom-u-hover-bg-bg-secondary-60',
  }[variant];

  const displayColor = selectedOption && isColorValue(selectedOption.value) ? selectedOption.value : null;

  return (
    <div
      ref={containerRef}
      className={`atom-u-relative atom-u-w-full atom-u-flex atom-u-flex-col atom-u-gap-1 ${className}`}
      onKeyDown={handleKeyDown}
      {...fieldFocusHandlers(onFocus, onBlur)}
    >
      {label && (
        <span
          id={labelId}
          className="atom-u-text-11px atom-u-font-medium atom-u-text-text-secondary atom-u-block atom-u-select-none"
        >
          {label}{required ? <span aria-hidden="true"> *</span> : null}
        </span>
      )}

      {name && <input type="hidden" name={name} form={form} value={selectedOption?.id ?? currentValue ?? ''} />}

      {/* Trigger Button */}
      <div className="atom-field-wrap">
      <div
        ref={setTriggerRef}
        id={id}
        role="combobox"
        {...pickDataAttrs(rest)}
        aria-expanded={isOpen}
        aria-busy={loading || undefined}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel || (label || ariaLabelledBy ? undefined : effectivePlaceholder)}
        aria-labelledby={label && !ariaLabel ? labelId : ariaLabelledBy}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-readonly={readOnly || undefined}
        aria-describedby={describedBy}
        tabIndex={disabled ? -1 : 0}
        autoFocus={autoFocus && !disabled}
        onClick={() => !disabled && !readOnly && setIsOpen(!isOpen)}
        onKeyDown={handleTriggerKeyDown}
        className={`atom-token-select-trigger${variant === 'primary' || variant === 'subtle-surface' ? ` atom-token-select--${variant}` : ''}${componentType ? ` atom-token-select--${componentType}` : ''} atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-rounded-radius-sm ${showClear ? 'atom-token-select-trigger-clearable ' : ''}${readOnly ? 'atom-u-cursor-default' : 'atom-u-cursor-pointer'} atom-u-select-none atom-u-transition-all atom-u-outline-none atom-u-focus-visible-ring-1 atom-u-focus-visible-ring-accent-primary ${sizeClasses} ${variantClasses} ${
          disabled ? 'atom-u-opacity-50 atom-u-cursor-not-allowed atom-u-pointer-events-none' : ''
        } ${isOpen ? 'atom-u-ring-1 atom-u-ring-accent-primary atom-u-border-accent-primary' : ''}`}
      >
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-min-w-0 atom-u-flex-1">
          {/* Color Preview Swatch */}
          {showColorSwatch && displayColor && (
            <span
              style={{ backgroundColor: displayColor }}
              className="atom-u-w-4 atom-u-h-4 atom-u-rounded-xs atom-u-border atom-u-border-border-subtle atom-u-shrink-0"
              title={displayColor}
            />
          )}

          {/* Token Name & Value */}
          <span className="atom-u-truncate atom-u-font-medium atom-u-text-text-primary">
            {selectedOption ? selectedOption.name : effectivePlaceholder}
          </span>

          {/* Value Badge */}
          {showValueBadge && selectedOption && (
            <span className="atom-u-text-10px atom-u-font-mono atom-u-px-1 atom-u-py-0-2 atom-u-rounded atom-u-bg-bg-secondary atom-u-text-text-secondary atom-u-shrink-0 atom-u-border atom-u-border-border-subtle-50">
              {selectedOption.value}
            </span>
          )}
        </div>

        {/* Chevron Icon */}
        <ChevronDown
          className={`atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-muted atom-u-shrink-0 atom-u-transition-transform atom-u-duration-200 ${
            isOpen ? 'atom-u-rotate-180 atom-u-text-accent-primary' : ''
          }`}
        />
      </div>
      {showClear && (
        <div className="atom-field-actions atom-select-clear">
          <button type="button" className="atom-field-action" aria-label={labels.clearSelection} onClick={clearSelection}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      </div>

      {error ? (
        <span id={messageId} className="atom-field-error">{error}</span>
      ) : helperText ? (
        <span id={messageId} className="atom-field-help">{helperText}</span>
      ) : null}

      {/* Floating Popover Dropdown */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-busy={loading || undefined}
          className="atom-u-absolute atom-u-top-full atom-u-left-0 atom-u-right-0 atom-u-z-50 atom-u-mt-1 atom-u-min-w-280px atom-u-max-w-420px atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden atom-u-animate-in atom-u-fade-in atom-u-zoom-in-95 atom-u-duration-100 atom-u-flex atom-u-flex-col"
          style={{ maxHeight: '340px' }}
        >
          {/* Search Bar Header */}
          <div className="atom-u-p-2 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-shrink-0">
            <div className="atom-u-relative atom-u-flex-1">
              <Input
                ref={searchInputRef}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="done"
                value={searchQuery}
                aria-controls={listboxId}
                aria-activedescendant={activeIndex >= 0 && filteredOptions[activeIndex] ? optionId(activeIndex) : undefined}
                onChange={(e) => { setSearchQuery(e.target.value); setActiveIndex(0); }}
                onKeyDown={handleSearchKeyDown}
                placeholder={labels.tokenSearchPlaceholder}
                leftIcon={<Search className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-muted" />}
                className="atom-u-h-7 atom-u-text-xs atom-u-bg-bg-primary"
              />
              {searchQuery && (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={labels.clearSearch}
                  onClick={() => setSearchQuery('')}
                  onKeyDown={activateOnKey(() => setSearchQuery(''))}
                  className="atom-u-absolute atom-u-end-2 atom-u-top-1-2 atom-u-translate-y-1-2 atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-cursor-pointer"
                  title={labels.clearSearch}
                >
                  <X className="atom-u-w-3 atom-u-h-3" />
                </div>
              )}
            </div>
          </div>

          {/* Quick Family Chips Row */}
          {uniqueFamilies.length > 1 && (
            <div className="atom-u-px-2 atom-u-py-1-5 atom-u-border-b atom-u-border-border-subtle-60 atom-u-bg-bg-secondary-20 atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-overflow-x-auto atom-u-shrink-0 atom-u-scrollbar-none">
              <span
                role="button"
                tabIndex={0}
                aria-pressed={selectedFamily === 'all'}
                onClick={() => { setSelectedFamily('all'); setActiveIndex(0); }}
                onKeyDown={activateOnKey(() => { setSelectedFamily('all'); setActiveIndex(0); })}
                className={`atom-u-text-10px atom-u-font-mono atom-u-px-2 atom-u-py-0-5 atom-u-rounded atom-u-cursor-pointer atom-u-transition atom-u-shrink-0 ${
                  selectedFamily === 'all'
                    ? 'atom-u-bg-accent-primary atom-u-text-white atom-u-font-semibold'
                    : 'atom-u-bg-bg-primary atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-border atom-u-border-border-subtle'
                }`}
              >
                {labels.all} ({options.length})
              </span>
              {uniqueFamilies.map((fam) => {
                const count = options.filter(
                  (o) => o.family === fam || o.category === fam
                ).length;
                return (
                  <span
                    key={fam}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedFamily === fam}
                    onClick={() => { setSelectedFamily(fam); setActiveIndex(0); }}
                    onKeyDown={activateOnKey(() => { setSelectedFamily(fam); setActiveIndex(0); })}
                    className={`atom-u-text-10px atom-u-font-mono atom-u-px-2 atom-u-py-0-5 atom-u-rounded atom-u-cursor-pointer atom-u-transition atom-u-shrink-0 atom-u-capitalize ${
                      selectedFamily === fam
                        ? 'atom-u-bg-accent-primary atom-u-text-white atom-u-font-semibold'
                        : 'atom-u-bg-bg-primary atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-border atom-u-border-border-subtle'
                    }`}
                  >
                    {fam} ({count})
                  </span>
                );
              })}
            </div>
          )}

          {/* Options List */}
          <div className="atom-u-overflow-y-auto atom-u-flex-1 atom-u-divide-y atom-u-divide-border-subtle-30">
            {filteredOptions.length === 0 ? (
              <div className="atom-u-p-4 atom-u-text-center atom-u-text-xs atom-u-text-text-muted atom-u-flex atom-u-flex-col atom-u-items-center atom-u-justify-center atom-u-gap-1">
                <Search className="atom-u-w-4 atom-u-h-4 atom-u-opacity-40 atom-u-mb-1" />
                {loading ? (
                  <span className="atom-token-select-loading" role="status">{loadingText ?? labels.optionsLoading}</span>
                ) : (
                <span>{emptyText ?? labels.tokenEmpty}</span>
                )}
                {!loading && (
                <span className="atom-u-text-10px atom-u-opacity-70">
                  {labels.tokenEmptyHint}
                </span>
                )}
              </div>
            ) : (
              filteredOptions.map((opt, index) => {
                const isSelected = opt.id === currentValue || opt.value === currentValue;
                const isColor = isColorValue(opt.value);

                return (
                  <div
                    key={opt.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => pick(opt)}
                    className={`atom-u-px-2-5 atom-u-py-1-5 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-cursor-pointer atom-u-transition atom-u-text-xs atom-u-select-none ${
                      isSelected
                        ? 'atom-u-bg-accent-primary-10 atom-u-border-s-2 atom-u-border-accent-primary'
                        : index === activeIndex
                          ? 'atom-u-bg-bg-secondary-60'
                          : 'atom-u-hover-bg-bg-secondary-70'
                    }`}
                  >
                    <div className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-min-w-0 atom-u-flex-1">
                      {/* Selection Checkmark */}
                      <span className="atom-u-w-3-5 atom-u-h-3-5 atom-u-flex atom-u-items-center atom-u-justify-center atom-u-shrink-0">
                        {isSelected ? (
                          <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                        ) : null}
                      </span>

                      {/* Swatch */}
                      {showColorSwatch && isColor && (
                        <span
                          style={{ backgroundColor: opt.value }}
                          className="atom-u-w-4 atom-u-h-4 atom-u-rounded-xs atom-u-border atom-u-border-border-subtle atom-u-shrink-0"
                        />
                      )}

                      {/* Token Details */}
                      <div className="atom-u-flex atom-u-flex-col atom-u-min-w-0">
                        <span
                          className={`atom-u-truncate atom-u-text-xs ${
                            isSelected
                              ? 'atom-u-font-bold atom-u-text-accent-primary'
                              : 'atom-u-font-medium atom-u-text-text-primary'
                          }`}
                        >
                          {opt.name}
                        </span>
                        {showVarId && (
                          <span className="atom-u-text-10px atom-u-font-mono atom-u-text-text-muted atom-u-truncate">
                            var({opt.id})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Value Badge */}
                    <div className="atom-u-shrink-0 atom-u-flex atom-u-items-center atom-u-gap-1">
                      {opt.family && (
                        <span className="atom-u-text-9px atom-u-font-mono atom-u-px-1 atom-u-py-0-2 atom-u-rounded atom-u-bg-bg-secondary-60 atom-u-text-text-muted atom-u-uppercase">
                          {opt.family}
                        </span>
                      )}
                      <span className="atom-u-text-10px atom-u-font-mono atom-u-px-1-5 atom-u-py-0-5 atom-u-rounded atom-u-bg-bg-secondary atom-u-text-text-secondary atom-u-border atom-u-border-border-subtle-50">
                        {opt.value}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Info */}
          <div className="atom-u-px-2-5 atom-u-py-1 atom-u-bg-bg-secondary-30 atom-u-border-t atom-u-border-border-subtle atom-u-text-10px atom-u-font-mono atom-u-text-text-muted atom-u-flex atom-u-items-center atom-u-justify-between atom-u-shrink-0">
            <span>{labels.tokenCount(filteredOptions.length)}</span>
            <span className="atom-u-flex atom-u-items-center atom-u-gap-1">
              <Sparkles className="atom-u-w-2-5 atom-u-h-2-5 atom-u-text-accent-primary" />
              W3C DTCG
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
TokenSelect.displayName = 'TokenSelect';
