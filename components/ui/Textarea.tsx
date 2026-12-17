import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength?: number;
  label?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ maxLength, label, value, className = '', id, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
    const textareaId = id || React.useId();
    const counterId = maxLength ? `${textareaId}-counter` : undefined;
    const describedBy = [ariaDescribedBy, counterId].filter(Boolean).join(' ') || undefined;
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className="atom-textarea-group">
        {label && <label htmlFor={textareaId} className="atom-textarea-label">{label}</label>}
        <textarea ref={ref} id={textareaId} value={value} maxLength={maxLength} aria-describedby={describedBy} className={`atom-textarea ${className}`} {...props} />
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
