import type React from 'react';

/**
 * Focus callbacks for custom form controls. Native fields fire
 * onFocus/onBlur per element; a group control (RadioGroup, Rating,
 * ToggleGroup) or a popup control (Select, TokenSelect) is one field,
 * so the callbacks must fire only when focus enters or leaves the whole
 * control — arrowing between options, or moving from a trigger into its
 * search input, is not leaving the field and must not mark it touched.
 * Spread the result on the control's root element; React focus/blur
 * bubble, so every focusable descendant is covered.
 */
export function fieldFocusHandlers(
  onFocus?: () => void,
  onBlur?: () => void,
): {
  onFocus: (e: React.FocusEvent<HTMLElement>) => void;
  onBlur: (e: React.FocusEvent<HTMLElement>) => void;
} {
  const outside = (e: React.FocusEvent<HTMLElement>) =>
    !e.currentTarget.contains(e.relatedTarget as Node | null);
  return {
    onFocus: (e) => {
      if (outside(e)) onFocus?.();
    },
    onBlur: (e) => {
      if (outside(e)) onBlur?.();
    },
  };
}
