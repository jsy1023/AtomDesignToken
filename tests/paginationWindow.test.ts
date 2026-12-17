import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Pagination, paginationItems } from '../components/ui/Pagination';

// Pagination used to render one button per page: totalPages=1000 produced
// 1,002 buttons (layout overflow, ~1,000 Tab stops), and an out-of-range
// currentPage rendered with no aria-current page at all.
describe('Pagination page window', () => {
  it('shows every page when there are few', () => {
    expect(paginationItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationItems(1, 1)).toEqual([1]);
    expect(paginationItems(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('windows large page counts around the current page', () => {
    expect(paginationItems(500, 1000)).toEqual([1, 'ellipsis', 499, 500, 501, 'ellipsis', 1000]);
    expect(paginationItems(1, 1000)).toEqual([1, 2, 'ellipsis', 1000]);
    expect(paginationItems(1000, 1000)).toEqual([1, 'ellipsis', 999, 1000]);
    expect(paginationItems(4, 8)).toEqual([1, 'ellipsis', 3, 4, 5, 'ellipsis', 8]);
  });

  it('clamps out-of-range and non-finite input instead of rendering no current page', () => {
    expect(paginationItems(99, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationItems(0, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationItems(Number.NaN, 0)).toEqual([1]);
  });

  it('renders at most 9 buttons for 1,000 pages, with the current page marked', () => {
    const html = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 500, totalPages: 1000 }),
    );
    expect((html.match(/<button/g) || []).length).toBeLessThanOrEqual(9);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="500 페이지"');
    expect(html).toContain('atom-pagination-ellipsis');
    expect(html).toContain('aria-hidden="true"');
  });

  it('marks the clamped page current when currentPage is out of range', () => {
    const html = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 99, totalPages: 5 }),
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="5 페이지"');
  });
});
