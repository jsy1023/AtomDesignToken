import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  NavbarLink,
  NavbarMobileMenu,
  NavbarNav,
  NavbarToggle,
} from '../components/ui/Navbar';
import { GALLERY_COMPONENTS } from '../lib/data/components';

// Navbar gaps found by using it as a screen-reader user would:
// 1. NavbarLink `active` was visual only — no aria-current, unlike
//    Nav/Sidebar/BottomNav/Pagination which all announce the page.
// 2. NavbarToggle announced expanded state but had no documented way to
//    point at the menu it controls (aria-controls), its icon was not
//    hidden from AT, and its fixed English label ignored open/closed.
// 3. NavbarNav/NavbarMobileMenu rendered plain divs, so the primary and
//    mobile navigation were not landmarks at all.
// 4. The gallery HTML snippet for "navbar" was Tree markup copied by
//    mistake, and the blur prop default in docs disagreed with the code.
describe('Navbar accessibility and docs', () => {
  it('active link announces aria-current, inactive does not', () => {
    const active = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: '#a', active: true }, '대시보드'),
    );
    expect(active).toContain('aria-current="page"');
    const inactive = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: '#b' }, '통계'),
    );
    expect(inactive).not.toContain('aria-current');
  });

  it('explicit aria-current from the caller wins over active', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        NavbarLink,
        { href: '#a', active: true, 'aria-current': 'location' },
        '대시보드',
      ),
    );
    expect(html).toContain('aria-current="location"');
    expect(html).not.toContain('aria-current="page"');
  });

  it('toggle points at its menu via controlsId and hides its icon', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavbarToggle, {
        isOpen: true,
        controlsId: 'mobile-menu',
      }),
    );
    expect(html).toContain('aria-controls="mobile-menu"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-label="메뉴 닫기"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('closed toggle label says open, caller label wins', () => {
    const closed = renderToStaticMarkup(
      React.createElement(NavbarToggle, { isOpen: false }),
    );
    expect(closed).toContain('aria-label="메뉴 열기"');
    const custom = renderToStaticMarkup(
      React.createElement(NavbarToggle, {
        isOpen: false,
        'aria-label': 'Open menu',
      }),
    );
    expect(custom).toContain('aria-label="Open menu"');
  });

  it('nav containers are labelled landmarks', () => {
    const nav = renderToStaticMarkup(
      React.createElement(NavbarNav, null, '링크'),
    );
    expect(nav).toContain('<nav');
    expect(nav).toContain('aria-label="주요 메뉴"');
    const menu = renderToStaticMarkup(
      React.createElement(
        NavbarMobileMenu,
        { isOpen: true, id: 'mobile-menu' },
        '링크',
      ),
    );
    expect(menu).toContain('<nav');
    expect(menu).toContain('id="mobile-menu"');
    expect(menu).toContain('aria-label="모바일 메뉴"');
  });

  it('gallery navbar snippet is navbar markup, blur default matches code', () => {
    const entry = GALLERY_COMPONENTS.find((c) => c.id === 'navbar');
    expect(entry).toBeDefined();
    expect(entry!.htmlSnippet).toContain('atom-navbar');
    expect(entry!.htmlSnippet).not.toContain('atom-tree');
    expect(entry!.htmlSnippet).toContain('aria-current="page"');
    const blur = entry!.propsSpec?.find((p) => p.name === 'blur');
    expect(blur?.defaultValue).toBe('false');
  });
});
