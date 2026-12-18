import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Nav, NavDropdownItem, NavLink } from '../components/ui/Nav';
import { NavbarBrand, NavbarLink } from '../components/ui/Navbar';

// Pattern audit (external links): link-bearing components cannot open an
// external page safely. Breadcrumb items and NavbarBrand have no target
// at all; NavLink/NavDropdownItem/NavbarLink pass target through but
// never add rel="noopener noreferrer", so target="_blank" keeps
// window.opener access to the host page. NavLink/NavDropdownItem also
// leak target/rel onto their button/span/div variants.
describe('external link target/rel', () => {
  it('breadcrumb item target=_blank renders with noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(Breadcrumb, {
        items: [
          { label: '문서', href: 'https://example.com/docs', target: '_blank' },
          { label: '현재' },
        ],
      } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('navbar brand target=_blank renders with noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavbarBrand, { href: 'https://example.com', target: '_blank' } as never, '브랜드'),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('nav link, dropdown item, navbar link add noopener for _blank', () => {
    const nav = renderToStaticMarkup(
      React.createElement(Nav, null,
        React.createElement(NavLink, { href: 'https://example.com', target: '_blank' }, '외부')),
    );
    expect(nav).toContain('rel="noopener noreferrer"');
    const item = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { href: 'https://example.com', target: '_blank', title: '외부' }),
    );
    expect(item).toContain('rel="noopener noreferrer"');
    const bar = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: 'https://example.com', target: '_blank' }, '외부'),
    );
    expect(bar).toContain('rel="noopener noreferrer"');
  });

  it('user rel tokens are preserved and merged, not replaced', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: 'https://example.com', target: '_blank', rel: 'nofollow noopener' }, '외부'),
    );
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('same-tab links gain no rel, and non-anchor variants leak no target/rel', () => {
    const plain = renderToStaticMarkup(
      React.createElement(NavbarLink, { href: '/home' }, '홈'),
    );
    expect(plain).not.toContain('rel=');
    const button = renderToStaticMarkup(
      React.createElement(Nav, null,
        React.createElement(NavLink, { asButton: true, href: 'https://example.com', target: '_blank', rel: 'nofollow' }, '버튼')),
    );
    expect(button).not.toContain('target=');
    expect(button).not.toContain('rel=');
    const div = renderToStaticMarkup(
      React.createElement(NavDropdownItem, { as: 'div', href: 'https://example.com', target: '_blank', rel: 'nofollow', title: '항목' }),
    );
    expect(div).not.toContain('target=');
    expect(div).not.toContain('rel=');
  });
});
