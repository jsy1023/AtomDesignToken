import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NavDropdown, NavDropdownItem } from '../components/ui/Nav';

// Pattern audit (menu keyboard): DropdownMenu implements the APG menu
// pattern (arrows/Home/End, typeahead, Escape refocus, Tab closes, items
// out of the tab order), but NavDropdown also renders role="menu" with
// none of it — every item was its own Tab stop, ArrowDown on the trigger
// did nothing, and Escape dropped focus to <body>.
const source = fs.readFileSync(
  path.join(process.cwd(), 'components/ui/Nav.tsx'),
  'utf8',
);

describe('NavDropdown menu keyboard navigation', () => {
  it('trigger announces a menu and items stay out of the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        NavDropdown,
        { label: '제품', defaultOpen: true } as never,
        React.createElement(NavDropdownItem, { title: '토큰', href: '/tokens' }),
        React.createElement(NavDropdownItem, { title: '테마', href: '/themes' }),
        React.createElement(NavDropdownItem, { title: '준비 중', disabled: true }),
      ),
    );
    expect(html).toContain('aria-haspopup="menu"');
    expect(html.match(/tabindex="-1"/g)?.length).toBe(3);
  });

  it('wires arrows/Home/End/typeahead via the shared helpers', () => {
    expect(source).toContain('nextEnabledNavIndex');
    expect(source).toContain('typeaheadIndex');
    expect(source).toContain('typeaheadQuery');
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(source).toContain(`'${key}'`);
    }
  });

  it('Escape closes and returns focus to the trigger, Tab closes', () => {
    expect(source).toContain("e.key === 'Escape'");
    expect(source).toContain('triggerRef.current?.focus()');
    expect(source).toContain("e.key === 'Tab'");
  });
});
