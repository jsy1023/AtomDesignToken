import fs from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Nav, NavLink } from '../components/ui/Nav';

// NavLink was the one component still carrying raw Tailwind utility
// classes (inline-flex, gap-1.5, text-(--accent-primary), -mb-[1px] …)
// after Tailwind was removed: none of them exist in the shipped
// css/atom-ui.css, so every NavLink rendered unstyled (no flex layout,
// no tabs underline) in a project that only installs atomsystem CSS.
// Its disabled anchor was also pointer-events-none only — still
// keyboard-focusable and Enter navigated, with no aria-disabled.
const css = fs.readFileSync('css/atom-ui.css', 'utf8');
const defined = new Set([...css.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]));

function classTokens(html: string): string[] {
  return [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean);
}

describe('NavLink classes resolve in shipped CSS', () => {
  it.each([
    ['default', {}],
    ['default active', { active: true }],
    ['pills active', { variant: 'pills', active: true }],
    ['tabs active', { variant: 'tabs', active: true }],
    ['tabs inactive', { variant: 'tabs' }],
    ['segmented', { variant: 'segmented' }],
    ['disabled', { disabled: true }],
  ] as const)('%s: every class is defined in css/atom-ui.css', (_name, props) => {
    const html = renderToStaticMarkup(
      React.createElement(NavLink, { href: '/home', ...props }, '홈'),
    );
    const missing = classTokens(html).filter((tok) => !defined.has(tok));
    expect(missing).toEqual([]);
  });

  it('tabs variant keeps its underline through atom utilities', () => {
    const html = renderToStaticMarkup(
      React.createElement(Nav, { variant: 'tabs' },
        React.createElement(NavLink, { href: '/a', active: true }, '활성'),
        React.createElement(NavLink, { href: '/b' }, '비활성'),
      ),
    );
    expect(html).toContain('atom-u-border-b-2');
    expect(html).toContain('atom-u-border-accent-primary');
    expect(html).toContain('atom-u-border-transparent');
  });

  it('disabled anchor is not focusable or navigable and announces itself', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavLink, { href: '/soon', disabled: true }, '준비 중'),
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).not.toContain('href=');
  });

  it('enabled anchor keeps href and no aria-disabled', () => {
    const html = renderToStaticMarkup(
      React.createElement(NavLink, { href: '/home' }, '홈'),
    );
    expect(html).toContain('href="/home"');
    expect(html).not.toContain('aria-disabled');
  });
});
