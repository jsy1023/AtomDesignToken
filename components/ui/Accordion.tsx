'use client';
import React, { useId, useState } from 'react';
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
    <div ref={ref} className={`atom-accordion ${className}`} {...pickDataAttrs(rest)}>
      {items.length === 0 && (
        <p className="atom-accordion-empty" role="status">{emptyText ?? atomLabels(locale).listEmpty}</p>
      )}
      {items.map((item, index) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${index}`;
        const panelId = `${baseId}-panel-${index}`;
        return (
          <div key={item.id} className="atom-accordion-item">
            <button
              type="button"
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
