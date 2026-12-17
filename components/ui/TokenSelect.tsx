'use client';

import React, { useState, useRef, useEffect, useMemo, useId } from 'react';
import { Search, ChevronDown, Check, X, Sparkles } from 'lucide-react';
import { Input } from './Input';
import { Badge } from './Badge';

export interface TokenOption {
  id: string; // e.g. '--atom-palette-blue-500'
  name: string; // e.g. 'Blue 500 (Brand Primary)'
  value: string; // e.g. 'var(--accent-primary)' or '8px'
  category?: 'color' | 'size' | 'spacing' | 'radius' | 'typography' | 'status' | string;
  family?: string; // e.g. 'blue', 'gray', 'emerald', 'neutral', 'status'
  description?: string;
}

export interface TokenSelectProps {
  options: TokenOption[];
  /** Controlled value (token id or value). Omit for uncontrolled use. */
  value?: string;
  /** Initial value when uncontrolled: picking updates the trigger itself,
      so screens without a parent state still show the chosen token. */
  defaultValue?: string;
  onChange?: (value: string, option?: TokenOption) => void;
  /** Form field name: the current token id rides a hidden input on submit. */
  name?: string;
  placeholder?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'outlined' | 'filled' | 'subtle';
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
  'aria-describedby'?: string;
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

export const TokenSelect: React.FC<TokenSelectProps> = ({
  options = [],
  value,
  defaultValue,
  onChange,
  name,
  placeholder = '토큰 검색 및 선택...',
  label,
  size = 'md',
  variant = 'outlined',
  disabled = false,
  className = '',
  showColorSwatch = true,
  showVarId = true,
  showValueBadge = true,
  id,
  'aria-label': ariaLabel,
  error,
  helperText,
  'aria-describedby': ariaDescribedBy,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFamily, setSelectedFamily] = useState<string>('all');
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const uid = useId().replace(/:/g, '');
  const listboxId = `atom-token-select-listbox-${uid}`;
  const messageId = error || helperText ? `atom-token-select-${uid}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const pick = (opt: TokenOption) => {
    if (value === undefined) setUncontrolledValue(opt.id);
    onChange?.(opt.id, opt);
    setIsOpen(false);
  };
  const containerRef = useRef<HTMLDivElement>(null);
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
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
      setSelectedFamily('all');
    }
  }, [isOpen]);

  // Handle keyboard events (Escape to close, Enter to select top)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Enter' && isOpen && filteredOptions.length > 0) {
      pick(filteredOptions[0]);
    }
  };

  // Size specific metrics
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
  }[variant];

  const displayColor = selectedOption && isColorValue(selectedOption.value) ? selectedOption.value : null;

  return (
    <div
      ref={containerRef}
      className={`atom-u-relative atom-u-w-full atom-u-flex atom-u-flex-col atom-u-gap-1 ${className}`}
      onKeyDown={handleKeyDown}
    >
      {label && (
        <label
          htmlFor={id}
          className="atom-u-text-11px atom-u-font-medium atom-u-text-text-secondary atom-u-block atom-u-select-none"
        >
          {label}
        </label>
      )}

      {name && <input type="hidden" name={name} value={selectedOption?.id ?? currentValue ?? ''} />}

      {/* Trigger Button */}
      <div
        id={id}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel || label || placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-rounded-radius-sm atom-u-cursor-pointer atom-u-select-none atom-u-transition-all atom-u-outline-none atom-u-focus-visible-ring-1 atom-u-focus-visible-ring-accent-primary ${sizeClasses} ${variantClasses} ${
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
            {selectedOption ? selectedOption.name : placeholder}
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
          className="atom-u-absolute atom-u-top-full atom-u-left-0 atom-u-right-0 atom-u-z-50 atom-u-mt-1 atom-u-min-w-280px atom-u-max-w-420px atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden atom-u-animate-in atom-u-fade-in atom-u-zoom-in-95 atom-u-duration-100 atom-u-flex atom-u-flex-col"
          style={{ maxHeight: '340px' }}
        >
          {/* Search Bar Header */}
          <div className="atom-u-p-2 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-shrink-0">
            <div className="atom-u-relative atom-u-flex-1">
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="토큰명, var ID, HEX 검색..."
                leftIcon={<Search className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-muted" />}
                className="atom-u-h-7 atom-u-text-xs atom-u-bg-bg-primary"
              />
              {searchQuery && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSearchQuery('')}
                  className="atom-u-absolute atom-u-right-2 atom-u-top-1-2 atom-u-translate-y-1-2 atom-u-text-text-muted atom-u-hover-text-text-primary atom-u-cursor-pointer"
                  title="검색어 지우기"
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
                onClick={() => setSelectedFamily('all')}
                className={`atom-u-text-10px atom-u-font-mono atom-u-px-2 atom-u-py-0-5 atom-u-rounded atom-u-cursor-pointer atom-u-transition atom-u-shrink-0 ${
                  selectedFamily === 'all'
                    ? 'atom-u-bg-accent-primary atom-u-text-white atom-u-font-semibold'
                    : 'atom-u-bg-bg-primary atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-border atom-u-border-border-subtle'
                }`}
              >
                전체 ({options.length})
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
                    onClick={() => setSelectedFamily(fam)}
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
                <span>일치하는 디자인 토큰이 없습니다.</span>
                <span className="atom-u-text-10px atom-u-opacity-70">
                  다른 키워드나 색상값(HEX)으로 검색해 보세요.
                </span>
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.id === currentValue || opt.value === currentValue;
                const isColor = isColorValue(opt.value);

                return (
                  <div
                    key={opt.id}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => pick(opt)}
                    className={`atom-u-px-2-5 atom-u-py-1-5 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-cursor-pointer atom-u-transition atom-u-text-xs atom-u-select-none ${
                      isSelected
                        ? 'atom-u-bg-accent-primary-10 atom-u-border-l-2 atom-u-border-accent-primary'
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
            <span>총 {filteredOptions.length}개 토큰</span>
            <span className="atom-u-flex atom-u-items-center atom-u-gap-1">
              <Sparkles className="atom-u-w-2-5 atom-u-h-2-5 atom-u-text-accent-primary" />
              W3C DTCG
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
