import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Modal } from '../components/ui/Modal';
import { NavDropdown } from '../components/ui/Nav';
import { Rating } from '../components/ui/Rating';
import { Sheet } from '../components/ui/Sheet';
import { SidebarSubMenu, SidebarToggle } from '../components/ui/Sidebar';

// Pattern audit (decorative marks): Accordion's chevron, Breadcrumb's
// separator, Stepper's check, NavbarToggle's and SidebarGroup's icons are
// aria-hidden, but the same kind of built-in decorative mark elsewhere is
// not: the Button loading spinner, Checkbox check, NavDropdown /
// SidebarToggle / SidebarSubMenu chevrons are unnamed inline SVGs (some
// screen readers announce them as an image, older engines tab to them),
// and the Modal/Sheet close glyph and Rating star are raw text inside an
// already-labelled control. The state they draw is already conveyed by
// aria-busy / checked / aria-expanded / aria-label / aria-checked, so the
// marks themselves must be hidden from assistive tech.
describe('decorative marks hidden from assistive tech', () => {
  it('button loading spinner svg is aria-hidden and not focusable', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { loading: true }, '저장'),
    );
    expect(html).toMatch(/<svg[^>]*class="atom-spinner"[^>]*aria-hidden="true"/);
    expect(html).toMatch(/<svg[^>]*class="atom-spinner"[^>]*focusable="false"/);
  });

  it('checkbox check svg is aria-hidden and not focusable', () => {
    const html = renderToStaticMarkup(
      React.createElement(Checkbox, { label: '동의', checked: true, readOnly: true }),
    );
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"[^>]*class="atom-checkbox-check"/);
    expect(html).toMatch(/<svg[^>]*focusable="false"[^>]*class="atom-checkbox-check"/);
  });

  it('nav dropdown chevron svg is aria-hidden', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavDropdown, { label: '메뉴', children: '항목' }),
    );
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('sidebar toggle and submenu chevron svgs are aria-hidden', () => {
    const toggle = renderToStaticMarkup(React.createElement(SidebarToggle, {}));
    expect(toggle).toMatch(/<svg[^>]*aria-hidden="true"/);
    const submenu = renderToStaticMarkup(
      React.createElement(SidebarSubMenu, { label: '설정', children: '항목' }),
    );
    expect(submenu).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('modal and sheet close glyphs are aria-hidden', () => {
    const modal = renderToStaticMarkup(
      React.createElement(Modal, { isOpen: true, title: '제목', children: '본문' }),
    );
    expect(modal).toContain('<span aria-hidden="true">✕</span>');
    const sheet = renderToStaticMarkup(
      React.createElement(Sheet, { isOpen: true, title: '제목', children: '본문' }),
    );
    expect(sheet).toContain('<span aria-hidden="true">✕</span>');
  });

  it('rating star glyph is aria-hidden', () => {
    const html = renderToStaticMarkup(
      React.createElement(Rating, { label: '평점', defaultValue: 3 }),
    );
    expect(html).toContain('<span aria-hidden="true">★</span>');
    expect(html).not.toContain('>★</button>');
  });
});
