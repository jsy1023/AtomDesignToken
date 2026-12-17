import React from 'react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  /** Accessible name for the nav landmark. Localize for non-English UIs. */
  ariaLabel?: string;
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  separator = '/',
  ariaLabel = 'Breadcrumb',
  className = '',
}) => {
  if (items.length === 0) return null;
  return (
    <nav className={`atom-breadcrumb ${className}`} aria-label={ariaLabel}>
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
                <a href={item.href}>{item.label}</a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
