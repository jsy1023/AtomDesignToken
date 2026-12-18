'use client';

import React from 'react';
import { atomLabels, type AtomLocale } from './labels';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength?: number;
  label?: string;
  /** Validation message shown under the field; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the field when there is no error. */
  helperText?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

function textLength(value: React.TextareaHTMLAttributes<HTMLTextAreaElement>['value']): number {
  if (value === undefined || value === null) return 0;
  return Array.isArray(value) ? value.join('').length : String(value).length;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ maxLength, label, error, helperText, locale, value, defaultValue, onChange, className = '', id, required, readOnly, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    // Unconditional: a conditional useId changes the hook count when the
    // id prop appears/disappears between renders and React unmounts the form.
    const generatedId = React.useId();
    const textareaId = id || generatedId;
    const counterId = maxLength ? `${textareaId}-counter` : undefined;
    const messageId = error || helperText ? `${textareaId}-message` : undefined;
    const describedBy = [ariaDescribedBy, messageId, counterId].filter(Boolean).join(' ') || undefined;
    // Uncontrolled use (defaultValue, no value) is the common form pattern:
    // the counter must start from defaultValue and follow typing, instead of
    // staying at 0 because `value` is undefined.
    const [uncontrolledLength, setUncontrolledLength] = React.useState(() => textLength(defaultValue));
    const currentLength = value !== undefined ? textLength(value) : uncontrolledLength;

    return (
      <div className="atom-textarea-group">
        {label && <label htmlFor={textareaId} className="atom-textarea-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
        <textarea
          ref={ref}
          id={textareaId}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          required={required}
          readOnly={readOnly}
          aria-readonly={readOnly || undefined}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`atom-textarea${error ? ' atom-field-invalid' : ''} ${className}`}
          onChange={(e) => {
            setUncontrolledLength(e.target.value.length);
            onChange?.(e);
          }}
          {...props}
        />
        {error ? (
          <span id={messageId} className="atom-field-error">{error}</span>
        ) : helperText ? (
          <span id={messageId} className="atom-field-help">{helperText}</span>
        ) : null}
        {maxLength && (
          <div id={counterId} className="atom-textarea-counter">
            {atomLabels(locale).charCount(currentLength, maxLength)}
          </div>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
