import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { GALLERY_COMPONENTS } from '../lib/data/components';

// Breadcrumb gaps found by using it as a screen-reader user would:
// 1. The separator was its own <li> inside the <ol>, so a 3-step path
//    announced as a 5-item list and the "/" was read aloud between steps.
// 2. propsSpec documented `separator: string | ReactNode` but the prop
//    type only accepted string, so an icon separator did not compile.
// 3. Empty items still rendered an empty nav landmark.
// 4. The landmark label was fixed English with no way to localize it,
//    and breadcrumb links had no focus-visible ring.
const PATH = [
  { label: '홈', href: '/' },
  { label: '컴포넌트', href: '/components' },
  { label: '캘린더' },
];

describe('Breadcrumb accessibility and docs', () => {
  it('separator is decorative, not a list item', () => {
    const html = renderToStaticMarkup(React.createElement(Breadcrumb, { items: PATH }));
    expect(html.match(/<li/g)).toHaveLength(3);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(html).toContain('aria-current="page"');
  });

  it('accepts a ReactNode separator as documented', () => {
    const html = renderToStaticMarkup(
      React.createElement(Breadcrumb, {
        items: PATH,
        separator: React.createElement('span', { className: 'chev' }, '›'),
      }),
    );
    expect(html).toContain('class="chev"');
  });

  it('renders nothing for an empty path instead of an empty landmark', () => {
    const html = renderToStaticMarkup(React.createElement(Breadcrumb, { items: [] }));
    expect(html).toBe('');
  });

  it('landmark label can be localized', () => {
    const html = renderToStaticMarkup(
      React.createElement(Breadcrumb, { items: PATH, ariaLabel: '브레드크럼' }),
    );
    expect(html).toContain('aria-label="브레드크럼"');
  });

  it('gallery snippet matches the shipped structure', () => {
    const entry = GALLERY_COMPONENTS.find((c) => c.id === 'breadcrumb');
    expect(entry).toBeTruthy();
    expect(entry!.htmlSnippet).not.toContain('<li class="atom-breadcrumb-separator">');
    expect(entry!.htmlSnippet).toContain('aria-hidden="true"');
  });

  it('breadcrumb links have a focus-visible ring', () => {
    const css = readFileSync('css/base/surfaces.css', 'utf8');
    expect(css).toMatch(/\.atom-breadcrumb-item a:focus-visible/);
  });
});
