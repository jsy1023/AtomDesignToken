'use client';

import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength?: number;
  label?: string;
}

function textLength(value: React.TextareaHTMLAttributes<HTMLTextAreaElement>['value']): number {
  if (value === undefined || value === null) return 0;
  return Array.isArray(value) ? value.join('').length : String(value).length;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ maxLength, label, value, defaultValue, onChange, className = '', id, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    const textareaId = id || React.useId();
    const counterId = maxLength ? `${textareaId}-counter` : undefined;
    const describedBy = [ariaDescribedBy, counterId].filter(Boolean).join(' ') || undefined;
    // Uncontrolled use (defaultValue, no value) is the common form pattern:
    // the counter must start from defaultValue and follow typing, instead of
    // staying at 0 because `value` is undefined.
    const [uncontrolledLength, setUncontrolledLength] = React.useState(() => textLength(defaultValue));
    const currentLength = value !== undefined ? textLength(value) : uncontrolledLength;

    return (
      <div className="atom-textarea-group">
        {label && <label htmlFor={textareaId} className="atom-textarea-label">{label}</label>}
        <textarea
          ref={ref}
          id={textareaId}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          aria-describedby={describedBy}
          className={`atom-textarea ${className}`}
          onChange={(e) => {
            setUncontrolledLength(e.target.value.length);
            onChange?.(e);
          }}
          {...props}
        />
        {maxLength && (
          <div id={counterId} className="atom-textarea-counter">
            {currentLength} / {maxLength}자
          </div>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
