import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Pagination } from '../components/ui/Pagination';
import { BottomNav } from '../components/ui/BottomNav';

// Last dead controls of the Switch/Select pattern: Pagination required a
// controlled currentPage and BottomNav a controlled value+onValueChange,
// so plan-generated screens rendered <Pagination currentPage={1}
// totalPages={1} /> and <BottomNav value="item-0" onValueChange={() => {}} />
// — page buttons and bottom-nav taps never moved anything. The homepage
// live gallery Pagination (currentPage={2}, no handler) was dead too.
const ITEMS = [
  { id: 'home', label: '홈' },
  { id: 'search', label: '검색' },
];

describe('Pagination/BottomNav work uncontrolled', () => {
  it('Pagination shows defaultPage as current without a controlled page', () => {
    const html = renderToStaticMarkup(React.createElement(Pagination, {
      defaultPage: 3, totalPages: 5,
    } as never));
    expect(html).toContain('aria-label="3 페이지"');
    expect(html).toMatch(/aria-current="page"[^>]*aria-label="3 페이지"|aria-label="3 페이지"[^>]*aria-current="page"/);
  });

  it('Pagination controlled currentPage still wins over defaultPage', () => {
    const html = renderToStaticMarkup(React.createElement(Pagination, {
      currentPage: 2, defaultPage: 3, totalPages: 5,
    } as never));
    expect(html).toMatch(/aria-current="page"[^>]*aria-label="2 페이지"|aria-label="2 페이지"[^>]*aria-current="page"/);
  });

  it('Pagination click updates internal state when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Pagination.tsx'), 'utf-8');
    expect(src).toContain('if (currentPage === undefined) setUncontrolledPage(next);');
  });

  it('BottomNav defaults to the first item active, defaultValue overrides', () => {
    const first = renderToStaticMarkup(React.createElement(BottomNav, { items: ITEMS } as never));
    expect(first).toMatch(/aria-current="page"[^>]*>홈|홈/);
    expect(first.indexOf('aria-current="page"')).toBeLessThan(first.indexOf('검색'));
    const second = renderToStaticMarkup(React.createElement(BottomNav, {
      items: ITEMS, defaultValue: 'search',
    } as never));
    expect(second.indexOf('aria-current="page"')).toBeGreaterThan(second.indexOf('홈'));
  });

  it('BottomNav tap updates internal state when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/BottomNav.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(item.id);');
  });

  it('plan codegen no longer emits dead Pagination/BottomNav wiring', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'lib/services/planCodegen/react.ts'), 'utf-8'); // Task 5-4 분해 후 React emitter 위치
    // plan 값이 없을 때만 기본값으로 채운다 (fdf0b3f에서 totalPages가 plan prop이 됨)
    expect(src).toContain("attrs.push('defaultPage={1}')");
    expect(src).toContain("attrs.push('totalPages={5}')");
    expect(src).not.toContain('onValueChange={() => {}}');
  });
});
