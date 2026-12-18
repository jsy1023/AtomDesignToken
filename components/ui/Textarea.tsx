'use client';

import React from 'react';
import { useFormReset } from './formReset';
import { atomLabels, type AtomLocale } from './labels';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength?: number;
  label?: string;
  /** Validation message shown under the field; marks it aria-invalid. */
  error?: string;
  /** Hint shown under the field when there is no error. */
  helperText?: string;
  /** Grow/shrink with the content instead of trapping long text in a
   *  fixed-height inner scroll. `rows` stays the minimum height and the
   *  manual resize handle is hidden while this is on. */
  autoResize?: boolean;
  /** Cap auto-resize growth at this many lines; beyond it the field
   *  scrolls internally instead of pushing the page down. Setting it
   *  implies `autoResize`. */
  maxRows?: number;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  /** One-click clear (×) button inside the field while it has text, so a
   *  filter/search field can return to empty. Hidden while empty,
   *  disabled or readOnly. */
  clearable?: boolean;
  /** Called after the clear button empties the field. */
  onClear?: () => void;
}

function textLength(value: React.TextareaHTMLAttributes<HTMLTextAreaElement>['value']): number {
  if (value === undefined || value === null) return 0;
  return Array.isArray(value) ? value.join('').length : String(value).length;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ maxLength, label, error, helperText, autoResize = false, maxRows, locale, clearable, onClear, value, defaultValue, onChange, className = '', id, required, readOnly, disabled, rows, form, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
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
    const auto = autoResize || maxRows !== undefined;

    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
    const setRef = React.useCallback((node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
    }, [ref]);

    // Fit the height to the content: reset to auto first so shrinking
    // (deleted lines) is measured too, then clamp between the `rows`
    // floor and the `maxRows` cap. scrollHeight includes padding but
    // not border, so add the border back or the last line clips.
    const adjustHeight = React.useCallback((el: HTMLTextAreaElement | null) => {
      if (!el || !auto) return;
      el.style.height = 'auto';
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
      const paddingY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const borderY = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const content = el.scrollHeight + borderY;
      const floor = lineHeight * (rows ?? 2) + paddingY + borderY;
      const cap = maxRows !== undefined
        ? lineHeight * maxRows + paddingY + borderY
        : Number.POSITIVE_INFINITY;
      el.style.height = `${Math.min(Math.max(content, floor), cap)}px`;
      el.style.overflowY = content > cap ? 'auto' : 'hidden';
    }, [auto, rows, maxRows]);

    // Mount, controlled value changes, and viewport resizes (rewrapping
    // changes the line count without any typing).
    React.useEffect(() => {
      if (!auto) return;
      adjustHeight(innerRef.current);
      const onResize = () => adjustHeight(innerRef.current);
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }, [auto, value, adjustHeight]);

    // A form reset restores the native value after the reset event, so
    // re-measure on the next frame; the counter mirrors defaultValue.
    useFormReset(innerRef, () => {
      if (value === undefined) setUncontrolledLength(textLength(defaultValue));
      if (auto) requestAnimationFrame(() => adjustHeight(innerRef.current));
    }, form);

    const showClear = Boolean(clearable && currentLength > 0 && !disabled && !readOnly);
    const handleClear = () => {
      const node = innerRef.current;
      if (node) {
        // Go through the native setter + input event so controlled
        // parents see the same change a keystroke would produce
        // (same pattern as Input's clear button).
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLTextAreaElement.prototype, 'value',
        )?.set;
        setter?.call(node, '');
        node.dispatchEvent(new Event('input', { bubbles: true }));
        adjustHeight(node);
        node.focus();
      }
      setUncontrolledLength(0);
      onClear?.();
    };

    return (
      <div className="atom-textarea-group">
        {label && <label htmlFor={textareaId} className="atom-textarea-label">{label}{required ? <span aria-hidden="true"> *</span> : null}</label>}
        <div className="atom-field-wrap">
          <textarea
            ref={setRef}
            id={textareaId}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            rows={rows}
            form={form}
            aria-readonly={readOnly || undefined}
            aria-required={required || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`atom-textarea${auto ? ' atom-textarea-auto-resize' : ''}${showClear ? ' atom-textarea-clearable' : ''}${error ? ' atom-field-invalid' : ''} ${className}`}
            onChange={(e) => {
              setUncontrolledLength(e.target.value.length);
              adjustHeight(e.currentTarget);
              onChange?.(e);
            }}
            {...props}
          />
          {showClear && (
            <div className="atom-field-actions atom-textarea-clear">
              <button type="button" className="atom-field-action" aria-label={atomLabels(locale).clearInput} onClick={handleClear}>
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
