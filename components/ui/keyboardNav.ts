/**
 * Shared keyboard-navigation math for Tabs / BottomNav / Sheet.
 * Pure functions so the behavior is unit-testable without a DOM.
 */

/** Next index for arrow/Home/End navigation, or null if key is not handled. Wraps around. */
export function nextNavIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

/** Index to focus when Tab is pressed inside a focus trap, or null to let the browser handle it. */
export function trapTabIndex(shiftKey: boolean, current: number, count: number): number | null {
  if (count <= 0) return null;
  if (current < 0) return shiftKey ? count - 1 : 0;
  if (!shiftKey && current === count - 1) return 0;
  if (shiftKey && current === 0) return count - 1;
  return null;
}

export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
