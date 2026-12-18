/**
 * Shared keyboard-navigation math for Tabs / BottomNav / Sheet.
 * Pure functions so the behavior is unit-testable without a DOM.
 */
import { useEffect, useRef } from 'react';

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

/**
 * Like nextNavIndex, but skips disabled entries (menus with disabled items).
 * current may be -1 (nothing focused yet): ArrowDown/Home land on the first
 * enabled entry, ArrowUp/End on the last. Null when no entry is enabled or
 * the key is not handled.
 */
export function nextEnabledNavIndex(key: string, current: number, disabled: boolean[]): number | null {
  const enabled = disabled.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0);
  if (enabled.length === 0) return null;
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight': {
      const next = enabled.find((i) => i > current);
      return next ?? enabled[0];
    }
    case 'ArrowUp':
    case 'ArrowLeft': {
      const prev = [...enabled].reverse().find((i) => i < current);
      return prev ?? enabled[enabled.length - 1];
    }
    case 'Home':
      return enabled[0];
    case 'End':
      return enabled[enabled.length - 1];
    default:
      return null;
  }
}

export interface TypeaheadState {
  buffer: string;
  at: number;
}

/**
 * Typeahead buffer for menu/listbox/tree: fast keystrokes accumulate into
 * one query ("a" then "p" -> "ap"), a pause over 700ms starts over, and
 * repeating the same letter keeps a one-letter query so each press cycles
 * to the next match, like native <select>. Null for space (activates) and
 * non-printable keys (arrows/Enter/... navigate or activate). Callers must
 * ignore keys with Ctrl/Meta/Alt so browser shortcuts keep working.
 */
export function typeaheadQuery(
  state: TypeaheadState | null,
  key: string,
  now: number,
): { state: TypeaheadState; query: string } | null {
  if (key.length !== 1 || key === ' ') return null;
  const fresh = !state || now - state.at > 700;
  const buffer = fresh ? key : state.buffer + key;
  const repeated = [...buffer].every((ch) => ch.toLowerCase() === key.toLowerCase());
  return { state: { buffer, at: now }, query: repeated ? key : buffer };
}

/**
 * Index of the next enabled label starting with the typeahead query
 * (case-insensitive), wrapping around. A one-letter query searches after
 * the current entry so repeated presses cycle; a longer query starts at
 * the current entry so refining "a" to "ap" stays in the Ap* group.
 * Null when nothing matches.
 */
export function typeaheadIndex(
  labels: string[],
  disabled: boolean[],
  current: number,
  query: string,
): number | null {
  const q = query.normalize('NFC').toLowerCase();
  if (!q || labels.length === 0) return null;
  const start = q.length > 1 ? Math.max(current, 0) : current + 1;
  for (let step = 0; step < labels.length; step++) {
    const i = (start + step) % labels.length;
    if (disabled[i]) continue;
    if (labels[i].trimStart().normalize('NFC').toLowerCase().startsWith(q)) return i;
  }
  return null;
}

/**
 * Date a calendar grid key moves focus to, or null if not handled.
 * Arrows move by day/week, Home/End to the week edges (Sunday start),
 * PageUp/PageDown by month (with Shift, by year), clamping the day
 * when the target month is shorter (Jan 31 -> Feb 28).
 */
export function calendarNavDate(key: string, date: Date, shiftKey = false): Date | null {
  const addDays = (days: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  const addMonths = (months: number) => {
    const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
  };
  switch (key) {
    case 'ArrowRight':
      return addDays(1);
    case 'ArrowLeft':
      return addDays(-1);
    case 'ArrowDown':
      return addDays(7);
    case 'ArrowUp':
      return addDays(-7);
    case 'Home':
      return addDays(-date.getDay());
    case 'End':
      return addDays(6 - date.getDay());
    case 'PageUp':
      return addMonths(shiftKey ? -12 : -1);
    case 'PageDown':
      return addMonths(shiftKey ? 12 : 1);
    default:
      return null;
  }
}

export interface TreeNavNode {
  id: string;
  parentId: string | null;
  hasChildren: boolean;
  expanded: boolean;
  disabled?: boolean;
  /** Node label, for typeahead matching. */
  label?: string;
}

export type TreeNavAction =
  | { type: 'focus'; id: string }
  | { type: 'expand'; id: string }
  | { type: 'collapse'; id: string };

/**
 * APG tree-view key handling over the visible nodes in render order.
 * Up/Down/Home/End move focus (skipping disabled, no wrap), Right expands a
 * closed parent or moves to its first child, Left collapses an open parent
 * or moves to the parent. Null when the key is not handled or does nothing.
 */
export function treeNavAction(
  key: string,
  visible: TreeNavNode[],
  currentId: string,
): TreeNavAction | null {
  const index = visible.findIndex((n) => n.id === currentId);
  if (index < 0) return null;
  const current = visible[index];
  const focusable = visible.filter((n) => !n.disabled);
  switch (key) {
    case 'ArrowDown': {
      const next = visible.slice(index + 1).find((n) => !n.disabled);
      return next ? { type: 'focus', id: next.id } : null;
    }
    case 'ArrowUp': {
      const prev = [...visible.slice(0, index)].reverse().find((n) => !n.disabled);
      return prev ? { type: 'focus', id: prev.id } : null;
    }
    case 'Home':
      return focusable[0] && focusable[0].id !== currentId
        ? { type: 'focus', id: focusable[0].id }
        : null;
    case 'End': {
      const last = focusable[focusable.length - 1];
      return last && last.id !== currentId ? { type: 'focus', id: last.id } : null;
    }
    case 'ArrowRight': {
      if (!current.hasChildren) return null;
      if (!current.expanded) return { type: 'expand', id: current.id };
      const firstChild = visible.find((n) => n.parentId === current.id && !n.disabled);
      return firstChild ? { type: 'focus', id: firstChild.id } : null;
    }
    case 'ArrowLeft': {
      if (current.hasChildren && current.expanded) return { type: 'collapse', id: current.id };
      return current.parentId ? { type: 'focus', id: current.parentId } : null;
    }
    default:
      return null;
  }
}

/**
 * Ancestor ids of a tree node, outermost first — the parents that must be
 * expanded for the node to be visible. [] for a root node, null when the id
 * is not in the tree (e.g. data has not loaded yet).
 */
export function treeAncestorIds<T extends { id: string; children?: T[] }>(
  nodes: T[],
  targetId: string,
): string[] | null {
  for (const node of nodes) {
    if (node.id === targetId) return [];
    if (node.children && node.children.length > 0) {
      const below = treeAncestorIds(node.children, targetId);
      if (below !== null) return [node.id, ...below];
    }
  }
  return null;
}

/** Index to focus when Tab is pressed inside a focus trap, or null to let the browser handle it. */
export function trapTabIndex(shiftKey: boolean, current: number, count: number): number | null {
  if (count <= 0) return null;
  if (current < 0) return shiftKey ? count - 1 : 0;
  if (!shiftKey && current === count - 1) return 0;
  if (shiftKey && current === 0) return count - 1;
  return null;
}

// tabindex="-1" elements (roving-tabindex options, dialog panels) are
// programmatically focusable but must not become Tab stops in a trap.
export const FOCUSABLE_SELECTOR =
  'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

/**
 * Reference-counted body scroll lock. Nested dialogs each acquire the
 * lock; scrolling is restored only when the last one closes (closing
 * the outer dialog first used to unlock the page under the inner
 * one). The scrollbar width is compensated with padding so the page
 * does not shift sideways when the scrollbar disappears.
 * Returns an idempotent release function.
 */
let scrollLockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (scrollLockCount === 0) {
    savedOverflow = document.body.style.overflow;
    savedPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      typeof window !== 'undefined'
        ? Math.max(0, window.innerWidth - document.documentElement.clientWidth)
        : 0;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const existing = Number.parseFloat(savedPaddingRight) || 0;
      document.body.style.paddingRight = `${existing + scrollbarWidth}px`;
    }
  }
  scrollLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0 && typeof document !== 'undefined') {
      document.body.style.overflow = savedOverflow;
      document.body.style.paddingRight = savedPaddingRight;
    }
  };
}

/**
 * Open-dialog stack: only the topmost dialog traps Tab and answers
 * Escape, so a nested dialog does not fight its parent and one
 * Escape press closes one dialog, not all of them.
 */
const dialogStack: object[] = [];

export function isTopmostDialog(token: object): boolean {
  return dialogStack[dialogStack.length - 1] === token;
}

/**
 * Focus management for aria-modal dialogs (Modal / Offcanvas / Sheet /
 * CommandPalette): moves focus into the panel on open, traps Tab
 * inside it, closes on Escape, locks body scroll, and restores focus
 * + scroll on close. The panel element should carry tabIndex={-1} so
 * it can take focus when it contains no focusable element.
 *
 * `panel` is the panel element itself (callback-ref state), not a ref
 * object: when OverlayPortal moves an initially-open dialog into
 * document.body after hydration the panel node is replaced, and the
 * trap must rebind and refocus. onClose is read through a ref so a
 * parent re-render with a fresh inline callback never re-runs the
 * effect and yanks focus back to the first focusable element.
 */
export function useDialogFocus(
  panel: HTMLElement | null,
  isOpen: boolean,
  onClose: () => void,
  closeOnEscape = true,
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const tokenRef = useRef<object | null>(null);
  if (tokenRef.current === null) tokenRef.current = {};
  const token = tokenRef.current;

  // Open session: capture the opener, lock scroll, join the stack.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const releaseScroll = lockBodyScroll();
    dialogStack.push(token);
    return () => {
      const index = dialogStack.indexOf(token);
      if (index >= 0) dialogStack.splice(index, 1);
      releaseScroll();
      previouslyFocused?.focus?.();
    };
  }, [isOpen, token]);

  // Trap: initial focus + Tab/Escape/focusin guard, topmost only.
  useEffect(() => {
    if (!isOpen || !panel) return;
    const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (first ?? panel).focus();
    const onKey = (e: KeyboardEvent) => {
      if (!isTopmostDialog(token)) return;
      if (closeOnEscape && e.key === 'Escape') { onCloseRef.current(); return; }
      if (e.key !== 'Tab') return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = trapTabIndex(e.shiftKey, current, items.length);
      if (next !== null) { e.preventDefault(); items[next].focus(); }
      else if (items.length === 0) e.preventDefault();
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!isTopmostDialog(token)) return;
      if (e.target instanceof Node && !panel.contains(e.target)) {
        const items = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        (items[0] ?? panel).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [panel, isOpen, closeOnEscape, token]);
}
