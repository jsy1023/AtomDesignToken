'use client';
import React, { useId, useRef, useState } from 'react';
import { nextEnabledNavIndex } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends DataAttrs {
  items: AccordionItem[];
  type?: 'single' | 'multiple';
  /** Item ids open on first render. In `single` mode only the first valid id opens. */
  defaultOpenIds?: string[];
  /** Controlled open item ids. Omit for uncontrolled use (see defaultOpenIds). */
  openIds?: string[];
  /** Called with the next open ids whenever a trigger toggles an item. */
  onOpenChange?: (openIds: string[]) => void;
  /** Message shown when items is empty. Defaults to the locale list-empty string. */
  emptyText?: string;
  /** Items are being fetched: container is aria-busy and the empty
   * message gives way to the loading message, so a fetch in flight is
   * not announced as "no items". Existing items stay visible. */
  loading?: boolean;
  /** Message shown while loading with no items yet. */
  loadingText?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(function Accordion({
  items,
  type = 'single',
  defaultOpenIds = [],
  openIds: controlledOpenIds,
  onOpenChange,
  emptyText,
  loading,
  loadingText,
  locale,
  className = '',
  ...rest
}, ref) {
  // Per-instance id base: two accordions with the same item ids on one page
  // must not share trigger/panel ids, or aria-controls points at the other
  // accordion's panel.
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const sanitize = (ids: string[]) => {
    const valid = ids.filter((id) =>
      items.some((item) => item.id === id && !item.disabled),
    );
    return type === 'single' ? valid.slice(0, 1) : valid;
  };
  const [uncontrolledOpenIds, setUncontrolledOpenIds] = useState<string[]>(() =>
    sanitize(defaultOpenIds),
  );
  const openIds =
    controlledOpenIds !== undefined ? sanitize(controlledOpenIds) : uncontrolledOpenIds;

  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // APG accordion: ArrowDown/ArrowUp/Home/End move between headers
  // (skipping disabled, wrapping) so keyboard users need not Tab through
  // every open panel to reach the next header. Left/Right stay native.
  const handleTriggerKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const next = nextEnabledNavIndex(e.key, index, items.map((item) => !!item.disabled));
    if (next === null) return;
    e.preventDefault();
    triggerRefs.current[next]?.focus();
  };

  const toggle = (id: string) => {
    const next =
      type === 'single'
        ? openIds.includes(id)
          ? []
          : [id]
        : openIds.includes(id)
          ? openIds.filter((item) => item !== id)
          : [...openIds, id];
    if (controlledOpenIds === undefined) setUncontrolledOpenIds(next);
    onOpenChange?.(next);
  };

  return (
    <div ref={ref} className={`atom-accordion ${className}`} aria-busy={loading || undefined} {...pickDataAttrs(rest)}>
      {items.length === 0 && (loading ? (
        <p className="atom-accordion-loading" role="status">{loadingText ?? atomLabels(locale).optionsLoading}</p>
      ) : (
        <p className="atom-accordion-empty" role="status">{emptyText ?? atomLabels(locale).listEmpty}</p>
      ))}
      {items.map((item, index) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${index}`;
        const panelId = `${baseId}-panel-${index}`;
        return (
          <div key={item.id} className="atom-accordion-item">
            <button
              type="button"
              ref={(el) => { triggerRefs.current[index] = el; }}
              onKeyDown={(e) => handleTriggerKeyDown(e, index)}
              id={triggerId}
              className="atom-accordion-trigger"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              disabled={item.disabled}
            >
              <span>{item.title}</span>
              <span
                className="atom-accordion-icon"
                aria-hidden="true"
                style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
              >
                ▾
              </span>
            </button>
            {/* Panel stays mounted (hidden) so aria-controls always resolves
                and screen readers can name the region by its trigger. */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className="atom-accordion-content"
              hidden={!isOpen}
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
});
Accordion.displayName = 'Accordion';
