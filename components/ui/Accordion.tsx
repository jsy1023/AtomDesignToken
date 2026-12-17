'use client';
import React, { useId, useState } from 'react';

export interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  type?: 'single' | 'multiple';
  /** Item ids open on first render. In `single` mode only the first valid id opens. */
  defaultOpenIds?: string[];
  className?: string;
}

export const Accordion: React.FC<AccordionProps> = ({
  items,
  type = 'single',
  defaultOpenIds = [],
  className = '',
}) => {
  // Per-instance id base: two accordions with the same item ids on one page
  // must not share trigger/panel ids, or aria-controls points at the other
  // accordion's panel.
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [openIds, setOpenIds] = useState<string[]>(() => {
    const valid = defaultOpenIds.filter((id) =>
      items.some((item) => item.id === id && !item.disabled),
    );
    return type === 'single' ? valid.slice(0, 1) : valid;
  });

  const toggle = (id: string) => {
    if (type === 'single') {
      setOpenIds(openIds.includes(id) ? [] : [id]);
    } else {
      setOpenIds(openIds.includes(id) ? openIds.filter((item) => item !== id) : [...openIds, id]);
    }
  };

  return (
    <div className={`atom-accordion ${className}`}>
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
};
