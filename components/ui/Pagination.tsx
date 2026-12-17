'use client';

import React from 'react';

export interface PaginationProps {
  /** Controlled page. Omit for uncontrolled use (clicks update internal state). */
  currentPage?: number;
  /** Page shown first when uncontrolled. */
  defaultPage?: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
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

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  defaultPage = 1,
  totalPages,
  onPageChange,
  className = '',
}) => {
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

  return (
    <nav className={`atom-pagination ${className}`} aria-label="페이지 네비게이션">
      <button
        type="button"
        disabled={current <= 1}
        onClick={() => goTo(current - 1)}
        className="atom-pagination-btn"
        aria-label="이전 페이지"
      >
        &lt; 이전
      </button>
      {items.map((item, i) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${i}`} className="atom-pagination-ellipsis" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => goTo(item)}
            className={`atom-pagination-btn ${item === current ? 'atom-pagination-active' : ''}`}
            aria-current={item === current ? 'page' : undefined}
            aria-label={`${item} 페이지`}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={current >= total}
        onClick={() => goTo(current + 1)}
        className="atom-pagination-btn"
        aria-label="다음 페이지"
      >
        다음 &gt;
      </button>
    </nav>
  );
};
