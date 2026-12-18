import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SidebarMenuButton, SidebarMenuItem } from '../components/ui/Sidebar';

// Pattern audit (sidebar menu links): Button/Card/Pagination/BottomNav
// gained link rendering, but the sidebar — the primary navigation surface
// of a dashboard — only rendered <button>/<div> menu items. Its own HTML
// snippet shows an <a>, yet the React API could not produce one, so real
// apps hand-rolled anchors or lost middle-click/copy-link/crawl.
describe('Sidebar menu items as links', () => {
  it('SidebarMenuItem label with href renders an anchor with aria-current', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '대시보드', href: '/', active: true } as never),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain('<button');
  });

  it('SidebarMenuItem disabled link drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '준비 중', href: '/soon', disabled: true } as never),
    );
    expect(html).not.toContain('href="/soon"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('SidebarMenuItem _blank link merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '문서', href: 'https://example.com', target: '_blank' } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('SidebarMenuButton with href renders an anchor (the composed pattern)', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        SidebarMenuItem,
        null,
        React.createElement(SidebarMenuButton, { href: '/users', active: true } as never, '사용자 관리'),
      ),
    );
    expect(html).toContain('href="/users"');
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain('<button');
  });

  it('SidebarMenuButton disabled link drops href; href-less stays a button', () => {
    const disabled = renderToStaticMarkup(
      React.createElement(SidebarMenuButton, { href: '/soon', disabled: true } as never, '준비 중'),
    );
    expect(disabled).not.toContain('href="/soon"');
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('tabindex="-1"');
    const plain = renderToStaticMarkup(
      React.createElement(SidebarMenuButton, { onClick: () => {} }, '설정'),
    );
    expect(plain).toContain('<button');
    expect(plain).not.toContain('<a ');
  });

  it('SidebarMenuItem label without href/onClick stays a static div', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '대시보드' }),
    );
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('<button');
  });
});
