import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Card } from '../components/ui/Card';

// Pattern audit (clickable div keyboard operation): NavDropdownItem and
// NavbarBrand already make onClick divs keyboard-operable, but an
// interactive Card (cursor: pointer + a :focus-visible outline in the CSS)
// rendered a plain div — the outline could never show because the card was
// never focusable, and Enter/Space could not activate it. Mouse-only.
const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Card.tsx'), 'utf-8');
const noop = () => {};

describe('Card interactive keyboard operation', () => {
  it('interactive card with onClick is a focusable button', () => {
    const html = renderToStaticMarkup(
      React.createElement(Card, { interactive: true, onClick: noop }, '자산'),
    );
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
  });

  it('interactive card without onClick stays a plain hover surface', () => {
    const html = renderToStaticMarkup(React.createElement(Card, { interactive: true }, '자산'));
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('tabindex');
  });

  it('plain card is unchanged', () => {
    const html = renderToStaticMarkup(React.createElement(Card, null, '자산'));
    expect(html).not.toContain('role=');
    expect(html).not.toContain('tabindex');
  });

  it('user role/tabIndex win over the defaults', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Card,
        { interactive: true, onClick: noop, role: 'link', tabIndex: -1 } as never,
        '자산',
      ),
    );
    expect(html).toContain('role="link"');
    expect(html).toContain('tabindex="-1"');
  });

  it('Enter/Space activate via click, nested controls do not double-fire', () => {
    expect(src).toContain("e.key === 'Enter' || e.key === ' '");
    expect(src).toContain('e.currentTarget.click()');
    // A keydown bubbling from a nested button/link must not also trigger
    // the card.
    expect(src).toContain('e.target !== e.currentTarget');
    // The user onKeyDown still runs and can veto activation.
    expect(src).toContain('onKeyDown?.(e)');
    expect(src).toContain('e.defaultPrevented');
  });
});
