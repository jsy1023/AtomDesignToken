/**
 * Shared keyboard-navigation math for Tabs / BottomNav / Sheet.
 * Pure functions so the behavior is unit-testable without a DOM.
 */
import { useEffect, type RefObject } from 'react';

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
 * Focus management for aria-modal dialogs (Modal / Offcanvas / Sheet):
 * moves focus into the panel on open, traps Tab inside it, closes on
 * Escape, locks body scroll, and restores focus + scroll on close.
 * The panel element should carry tabIndex={-1} so it can take focus
 * when it contains no focusable element.
 */
export function useDialogFocus(
  panelRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onClose: () => void,
  closeOnEscape = true,
) {
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (first ?? panel)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = trapTabIndex(e.shiftKey, current, items.length);
      if (next !== null) { e.preventDefault(); items[next].focus(); }
      else if (items.length === 0) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [panelRef, isOpen, onClose, closeOnEscape]);
}
