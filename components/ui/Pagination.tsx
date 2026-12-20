'use client';

import React from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface PaginationProps extends DataAttrs {
  /** Controlled page. Omit for uncontrolled use (clicks update internal state). */
  currentPage?: number;
  /** Page shown first when uncontrolled. */
  defaultPage?: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
  /** URL for a page, e.g. (page) => `/posts?page=${page}`. When set,
      prev/page/next render as real links (middle-click, copy-link,
      shareable ?page= URLs, crawlable) instead of buttons; a plain
      click still calls onPageChange and navigation is not blocked.
      Omit for button-only (state-driven) pagination. */
  getPageHref?: (page: number) => string;
  /** Landmark name override — name each pagination when a screen has
      two (top/bottom) so a screen reader can tell them apart.
      Defaults to the locale pagination string. */
  'aria-label'?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  /** Registered variant (manifest): rounded = pill page buttons. Omit for the default look. */
  variant?: 'default' | 'rounded';
  className?: string;
}

export type PaginationItem = number | 'ellipsis';

/** Clamp to a valid 1-based page; non-finite input falls back to 1. */
function clampPage(page: number, totalPages: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(Math.floor(page), 1), totalPages);
}

/**
 * Page buttons to render: first, last, and the current page ± 1, with
 * 'ellipsis' where pages are skipped. Rendering every page made a
 * 1,000-page list produce 1,002 buttons (layout overflow + 1,000 Tab
 * stops), so the window is capped at 7 items.
 */
export function paginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  const total = Number.isFinite(totalPages) ? Math.max(Math.floor(totalPages), 1) : 1;
  const current = clampPage(currentPage, total);
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = [1, current - 1, current, current + 1, total]
    .filter((p, i, all) => p >= 1 && p <= total && all.indexOf(p) === i)
    .sort((a, b) => a - b);
  const items: PaginationItem[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push('ellipsis');
    items.push(p);
  });
  return items;
}

export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(function Pagination({
  currentPage,
  defaultPage = 1,
  totalPages,
  onPageChange,
  getPageHref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  locale,
  variant,
  className = '',
  ...rest
}, ref) {
  const labels = atomLabels(locale);
  const total = Number.isFinite(totalPages) ? Math.max(Math.floor(totalPages), 1) : 1;
  // Uncontrolled fallback: generated screens and live previews render
  // <Pagination totalPages={5} /> with no state wiring; without internal
  // state every page button was a dead click.
  const [uncontrolledPage, setUncontrolledPage] = React.useState(defaultPage);
  const current = clampPage(currentPage ?? uncontrolledPage, total);
  const items = paginationItems(current, total);
  const goTo = (page: number) => {
    const next = clampPage(page, total);
    if (currentPage === undefined) setUncontrolledPage(next);
    onPageChange?.(next);
  };

  // Link mode: plain clicks notify (state + onPageChange) and let the
  // browser follow the href — navigation is never blocked. Modified or
  // middle clicks open a new tab/window, so they must not also move
  // this page; leave them entirely to the browser.
  const onLinkClick = (page: number) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    goTo(page);
  };

  const renderControl = (
    page: number,
    content: React.ReactNode,
    ariaLabelText: string,
    disabled: boolean,
    active = false,
  ) => {
    const controlClassName = active ? 'atom-pagination-btn atom-pagination-active' : 'atom-pagination-btn';
    if (getPageHref) {
      // Anchors have no disabled attribute: drop href, mark
      // aria-disabled, and leave the tab order at the boundaries.
      return disabled ? (
        <a
          className={controlClassName}
          aria-label={ariaLabelText}
          aria-disabled="true"
          tabIndex={-1}
          onClick={(event) => event.preventDefault()}
        >
          {content}
        </a>
      ) : (
        <a
          href={getPageHref(page)}
          onClick={onLinkClick(page)}
          className={controlClassName}
          aria-current={active ? 'page' : undefined}
          aria-label={ariaLabelText}
        >
          {content}
        </a>
      );
    }
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => goTo(page)}
        className={controlClassName}
        aria-current={active ? 'page' : undefined}
        aria-label={ariaLabelText}
      >
        {content}
      </button>
    );
  };

  return (
    <nav ref={ref} className={`atom-pagination${variant ? ` atom-pagination--${variant}` : ''} ${className}`} aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? labels.pagination)} aria-labelledby={ariaLabelledBy} {...pickDataAttrs(rest)}>
      {renderControl(current - 1, <>&lt; {labels.prev}</>, labels.prevPage, current <= 1)}
      {items.map((item, i) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${i}`} className="atom-pagination-ellipsis" aria-hidden="true">
            …
          </span>
        ) : (
          <React.Fragment key={item}>
            {renderControl(item, item, labels.pageLabel(item), false, item === current)}
          </React.Fragment>
        ),
      )}
      {renderControl(current + 1, <>{labels.next} &gt;</>, labels.nextPage, current >= total)}
    </nav>
  );
});
Pagination.displayName = 'Pagination';
