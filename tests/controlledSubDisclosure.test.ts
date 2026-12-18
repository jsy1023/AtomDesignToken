import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NavDropdown } from '../components/ui/Nav';
import { SidebarGroup, SidebarSubMenu } from '../components/ui/Sidebar';

// Pattern audit (sub-component disclosure state): Accordion/Tree/
// DropdownMenu gained controlled open + onOpenChange, but the disclosure
// sub-components inside Nav and Sidebar kept their open state internal.
// A parent could not deep-link a sidebar section open, close a nav
// dropdown on route change, or observe either. SidebarGroup's collapsible
// header was also a clickable <div>: no keyboard focus, no aria-expanded.
const render = (el: unknown, props: Record<string, unknown>, children?: React.ReactNode) =>
  renderToStaticMarkup(React.createElement(el as never, props as never, children));

describe('controlled sub-component disclosure state', () => {
  it('NavDropdown renders controlled open and defaultOpen', () => {
    expect(render(NavDropdown, { label: '라이브러리' }, '메뉴 항목')).not.toContain('메뉴 항목');
    const open = render(NavDropdown, { label: '라이브러리', open: true }, '메뉴 항목');
    expect(open).toContain('메뉴 항목');
    expect(open).toContain('aria-expanded="true"');
    expect(render(NavDropdown, { label: '라이브러리', defaultOpen: true }, '메뉴 항목'))
      .toContain('메뉴 항목');
    // Controlled closed wins over defaultOpen.
    expect(render(NavDropdown, { label: '라이브러리', open: false, defaultOpen: true }, '메뉴 항목'))
      .not.toContain('메뉴 항목');
  });

  it('SidebarGroup collapsible header is a real button with aria-expanded', () => {
    const html = render(SidebarGroup, { label: '관리', collapsible: true }, '그룹 항목');
    expect(html).toContain('<button');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('그룹 항목');
    const closed = render(
      SidebarGroup,
      { label: '관리', collapsible: true, open: false, defaultOpen: true },
      '그룹 항목',
    );
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).not.toContain('그룹 항목');
    // Non-collapsible groups stay plain labels and always show children.
    const plain = render(SidebarGroup, { label: '관리' }, '그룹 항목');
    expect(plain).not.toContain('<button');
    expect(plain).toContain('그룹 항목');
  });

  it('SidebarSubMenu renders controlled open over defaultOpen', () => {
    expect(render(SidebarSubMenu, { label: '설정' }, '하위 항목')).not.toContain('하위 항목');
    const open = render(SidebarSubMenu, { label: '설정', open: true }, '하위 항목');
    expect(open).toContain('하위 항목');
    expect(open).toContain('aria-expanded="true"');
    expect(render(SidebarSubMenu, { label: '설정', open: false, defaultOpen: true }, '하위 항목'))
      .not.toContain('하위 항목');
  });

  it('each sub-component notifies the parent of state changes', () => {
    const src = (file: string) =>
      fs.readFileSync(path.join(process.cwd(), 'components/ui', file), 'utf-8');
    expect(src('Nav.tsx')).toContain('onOpenChange?.(');
    // SidebarGroup and SidebarSubMenu both live in Sidebar.tsx.
    expect(src('Sidebar.tsx').match(/onOpenChange\?\.\(/g)).toHaveLength(2);
  });
});
