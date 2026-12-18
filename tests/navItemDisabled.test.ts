import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NavDropdownItem } from '../components/ui/Nav';
import { NavbarBrand, NavbarLink } from '../components/ui/Navbar';
import { SidebarMenuButton, SidebarMenuItem } from '../components/ui/Sidebar';

// Pattern audit (nav item disabled / keyboard): NavLink and BottomNav
// already support a disabled item, but the other navigation items did
// not — a "coming soon" entry stayed navigable/clickable:
// 1. NavbarLink had no disabled at all (href + keyboard Enter worked).
// 2. NavDropdownItem had no disabled; its div mode was mouse-only
//    (role=menuitem + cursor-pointer, no tab stop, no Enter/Space).
// 3. SidebarMenuItem label mode was a cursor-pointer div: onClick landed
//    on the <li>, keyboard users could not activate it, active was
//    visual only, and there was no disabled.
// 4. NavbarBrand always looked clickable (cursor-pointer) even with no
//    href/onClick, and an onClick brand was mouse-only.
// 5. SidebarMenuButton accepted native disabled but kept cursor-pointer
//    with no dimming, so it still looked enabled.
describe('navigation item disabled and keyboard access', () => {
  it('NavbarLink disabled is not navigable or focusable and announces itself', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: '/soon', disabled: true } as any, '준비 중'),
    );
    expect(html).not.toContain('href="/soon"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('atom-u-cursor-not-allowed');
  });

  it('NavbarLink enabled keeps href and no aria-disabled', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: '/a' }, '대시보드'),
    );
    expect(html).toContain('href="/a"');
    expect(html).not.toContain('aria-disabled');
  });

  it('NavDropdownItem disabled anchor drops href, button uses native disabled', () => {
    const anchor = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { title: '준비 중', href: '/soon', disabled: true } as any),
    );
    expect(anchor).not.toContain('href="/soon"');
    expect(anchor).toContain('aria-disabled="true"');
    expect(anchor).toContain('tabindex="-1"');
    const button = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { title: '준비 중', asButton: true, disabled: true } as any),
    );
    expect(button).toContain('disabled=""');
  });

  it('NavDropdownItem div mode with onClick is a keyboard tab stop; disabled is not', () => {
    const enabled = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { title: '열기', onClick: () => {} } as any),
    );
    expect(enabled).toContain('tabindex="0"');
    const disabled = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { title: '준비 중', onClick: () => {}, disabled: true } as any),
    );
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('tabindex="-1"');
  });

  it('SidebarMenuItem label with onClick renders a real button with aria-current', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '대시보드', active: true, onClick: () => {} } as any),
    );
    expect(html).toContain('<button');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-current="page"');
  });

  it('SidebarMenuItem label disabled button is natively disabled; static label is not clickable-looking', () => {
    const disabled = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '준비 중', onClick: () => {}, disabled: true } as any),
    );
    expect(disabled).toContain('disabled=""');
    const staticLabel = renderToStaticMarkup(
      React.createElement(SidebarMenuItem, { label: '섹션' } as any),
    );
    expect(staticLabel).not.toContain('atom-u-cursor-pointer');
    expect(staticLabel).not.toContain('<button');
  });

  it('NavbarBrand without href/onClick does not look clickable; onClick brand is keyboard reachable', () => {
    const plain = renderToStaticMarkup(
      React.createElement(NavbarBrand, null, 'Atom'),
    );
    expect(plain).not.toContain('atom-u-cursor-pointer');
    const clickable = renderToStaticMarkup(
      React.createElement(NavbarBrand, { onClick: () => {} } as any, 'Atom'),
    );
    expect(clickable).toContain('role="button"');
    expect(clickable).toContain('tabindex="0"');
  });

  it('SidebarMenuButton disabled is dimmed and not-allowed', () => {
    const html = renderToStaticMarkup(
      React.createElement(SidebarMenuButton, { disabled: true }, '준비 중'),
    );
    expect(html).toContain('disabled=""');
    expect(html).toContain('atom-u-cursor-not-allowed');
    expect(html).toContain('atom-u-opacity-50');
  });
});
