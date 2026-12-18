'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Subscribe to the enclosing form's reset event. Uncontrolled custom
 * controls keep their value in React state, so without this a form
 * reset (초기화 button) restores native inputs but leaves them showing
 * — and submitting via their hidden input — the changed value.
 * Returns an unsubscribe function; no-op outside a form.
 */
export function subscribeFormReset(
  element: Element | null,
  reset: () => void,
  formId?: string,
): () => void {
  // A control associated via form="..." lives outside the form element,
  // so closest('form') misses it; resolve the owner by id instead.
  const form = (formId
    ? element?.ownerDocument?.getElementById(formId)
    : null) ?? element?.closest('form');
  if (!form) return () => {};
  form.addEventListener('reset', reset);
  return () => form.removeEventListener('reset', reset);
}

/**
 * Run `reset` when the enclosing form resets. Callers restore only
 * uncontrolled state to its default, matching native fields: a
 * controlled value stays parent-owned and native reset does not fire
 * change events, so neither does this.
 */
export function useFormReset(
  ref: RefObject<Element | null>,
  reset: () => void,
  formId?: string,
): void {
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useEffect(
    () => subscribeFormReset(ref.current, () => resetRef.current(), formId),
    [ref, formId],
  );
}
