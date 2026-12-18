import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Chart } from '../components/ui/Chart';
import { Container } from '../components/ui/Container';
import { Grid, Layout, Section, Stack } from '../components/ui/Layout';
import { NavDropdown } from '../components/ui/Nav';
import { NavbarMobileMenu } from '../components/ui/Navbar';
import { OffcanvasBody, OffcanvasFooter, OffcanvasHeader } from '../components/ui/Offcanvas';
import { SidebarSubMenu } from '../components/ui/Sidebar';
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';

// Pattern audit (layout/structure data-* + ref): form, display/nav and
// overlay components forward data-testid / data-analytics hooks and refs,
// but the remaining plain function components dropped the ref (scroll /
// measure / focus targets went nowhere) and the named-props-only ones
// (NavDropdown, ThemeSwitcher) silently dropped data-* hooks too. Every
// exported component must accept a ref; named-props ones must carry
// data-* exactly once on their root without overriding data-component.
const HOOKS = { 'data-testid': 'layout-x', 'data-analytics': 'home' } as const;

const REF_CASES: Array<[string, unknown]> = [
  ['Container', Container],
  ['Layout', Layout],
  ['Layout.Header', Layout.Header],
  ['Layout.Sidebar', Layout.Sidebar],
  ['Layout.Content', Layout.Content],
  ['Layout.Footer', Layout.Footer],
  ['Stack', Stack],
  ['Grid', Grid],
  ['Section', Section],
  ['Chart', Chart],
  ['NavDropdown', NavDropdown],
  ['NavbarMobileMenu', NavbarMobileMenu],
  ['OffcanvasHeader', OffcanvasHeader],
  ['OffcanvasBody', OffcanvasBody],
  ['OffcanvasFooter', OffcanvasFooter],
  ['SidebarSubMenu', SidebarSubMenu],
  ['ThemeSwitcher', ThemeSwitcher],
];

describe('layout/structure components forward refs and data-* hooks', () => {
  it.each(REF_CASES)('%s is a forwardRef component', (name, component) => {
    expect(
      (component as { $$typeof?: symbol }).$$typeof,
      `${name} must accept a ref (forwardRef), not drop it`,
    ).toBe(Symbol.for('react.forward_ref'));
  });

  it('NavDropdown renders data-* hooks once and keeps data-component', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavDropdown, { label: '메뉴', children: '항목', ...HOOKS }),
    );
    expect(html.match(/data-testid="layout-x"/g)).toHaveLength(1);
    expect(html.match(/data-analytics="home"/g)).toHaveLength(1);
    expect(html).toContain('data-component="nav-dropdown"');
  });

  it.each(['dropdown', 'pills', 'compact'] as const)(
    'ThemeSwitcher variant=%s renders data-* hooks once and keeps data-component',
    (variant) => {
      const html = renderToStaticMarkup(
        React.createElement(ThemeSwitcher, { variant, ...HOOKS }),
      );
      expect(html.match(/data-testid="layout-x"/g)).toHaveLength(1);
      expect(html.match(/data-analytics="home"/g)).toHaveLength(1);
      expect(html).toContain('data-component="theme-switcher"');
    },
  );

  it('Container/Layout/Chart keep spreading data-* hooks', () => {
    for (const element of [
      React.createElement(Container, { children: '본문', ...HOOKS } as React.ComponentProps<typeof Container>),
      React.createElement(Layout, { children: '본문', ...HOOKS } as React.ComponentProps<typeof Layout>),
      React.createElement(Chart, { data: [{ label: 'a', value: 1 }], ...HOOKS }),
    ]) {
      const html = renderToStaticMarkup(element);
      expect(html.match(/data-testid="layout-x"/g)).toHaveLength(1);
    }
  });
});
