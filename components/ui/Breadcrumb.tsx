import React from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  /** Link target (e.g. '_blank' for an external doc). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
}

export interface BreadcrumbProps extends DataAttrs {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  /** Accessible name for the nav landmark. Defaults to the locale label. */
  'aria-label'?: string;
  /** @deprecated Use 'aria-label' (the spelling every other component and plan codegen use). */
  ariaLabel?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb({
  items,
  separator = '/',
  'aria-label': ariaLabelProp,
  ariaLabel: ariaLabelAlias,
  'aria-labelledby': ariaLabelledBy,
  locale,
  className = '',
  ...rest
}, ref) {
  if (items.length === 0) return null;
  return (
    <nav ref={ref} className={`atom-breadcrumb ${className}`} aria-label={ariaLabelledBy ? undefined : (ariaLabelProp ?? ariaLabelAlias ?? atomLabels(locale).breadcrumb)} aria-labelledby={ariaLabelledBy} {...pickDataAttrs(rest)}>
      <ol className="atom-breadcrumb-list">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li
              key={idx}
              className={`atom-breadcrumb-item ${isLast ? 'atom-breadcrumb-current' : ''}`}
            >
              {idx > 0 && (
                <span className="atom-breadcrumb-separator" aria-hidden="true">
                  {separator}
                </span>
              )}
              {isLast || !item.href ? (
                <span aria-current={isLast ? 'page' : undefined}>{item.label}</span>
              ) : (
                <a href={item.href} target={item.target} rel={safeLinkRel(item.target, item.rel)}>{item.label}{item.target === '_blank' && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}</a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
});
Breadcrumb.displayName = 'Breadcrumb';
