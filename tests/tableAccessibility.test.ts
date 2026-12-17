import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { GALLERY_COMPONENTS } from '../lib/data/components';

// Table gaps found by following the gallery docs as a user would:
// 1. propsSpec documented `striped` and `hoverable`, but TableProps had
//    neither — following the docs was a type error and did nothing.
// 2. TableHead rendered <th> without scope, so screen readers had no
//    explicit header association for the column.
// 3. The wrapper scrolls horizontally (overflow: auto) but was not
//    keyboard-focusable, so keyboard users could not reach clipped columns.
function render(props: Record<string, unknown> = {}, headProps: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    React.createElement(
      Table,
      props,
      React.createElement(
        TableHeader,
        null,
        React.createElement(TableRow, null, React.createElement(TableHead, headProps, '이름')),
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, null, '김민수')),
      ),
    ),
  );
}

describe('Table documented props and accessibility', () => {
  it('hoverable defaults on and can be turned off, as documented', () => {
    expect(render()).toContain('atom-table-hoverable');
    expect(render({ hoverable: false })).not.toContain('atom-table-hoverable');
  });

  it('striped adds the stripe class only when set', () => {
    expect(render()).not.toContain('atom-table-striped');
    expect(render({ striped: true })).toContain('atom-table-striped');
  });

  it('header cells default to scope="col" and respect an explicit scope', () => {
    expect(render()).toContain('scope="col"');
    expect(render({}, { scope: 'row' })).toContain('scope="row"');
  });

  it('scroll wrapper is keyboard-focusable and a labelled region when named', () => {
    expect(render()).toContain('tabindex="0"');
    const labelled = render({ regionLabel: '회원 목록' });
    expect(labelled).toContain('role="region"');
    expect(labelled).toContain('aria-label="회원 목록"');
    // The label names the scroll region, not the table element itself.
    expect(labelled).not.toMatch(/<table[^>]*aria-label/);
  });

  it('CSS implements the documented effects with tokens', () => {
    const css = readFileSync('css/base/surfaces.css', 'utf8');
    expect(css).toContain('.atom-table-hoverable .atom-table-row:hover');
    expect(css).toContain('.atom-table-striped .atom-table-body > tr:nth-child(odd)');
    expect(css).toContain('.atom-table-wrap:focus-visible');
  });

  it('gallery props spec matches the implemented props', () => {
    const table = GALLERY_COMPONENTS.find((c) => c.id === 'table');
    const names = table?.propsSpec?.map((p) => p.name) ?? [];
    expect(names).toEqual(expect.arrayContaining(['striped', 'hoverable', 'regionLabel']));
  });
});
