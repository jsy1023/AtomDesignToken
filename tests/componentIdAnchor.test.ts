import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Avatar } from '../components/ui/Avatar';
import { BottomNav } from '../components/ui/BottomNav';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Calendar } from '../components/ui/Calendar';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { Progress } from '../components/ui/Progress';
import { Separator } from '../components/ui/Separator';
import { Sheet } from '../components/ui/Sheet';
import { Skeleton } from '../components/ui/Skeleton';
import { Stepper } from '../components/ui/Stepper';
import { Tooltip } from '../components/ui/Tooltip';
import { Tree } from '../components/ui/Tree';
import { pickDataAttrs } from '../components/ui/dataAttrs';

// Pattern audit (id anchor): form controls and HTML-spreading components
// accept an id (external <label htmlFor>, error-summary anchor links,
// scrollIntoView targets, aria-labelledby). The named-prop display/nav/
// overlay components destructured only named props, so an id passed to
// them was silently dropped — a section built from Accordion/Tree/
// Pagination could not be linked to or labelled from outside.
const CASES: Array<[string, React.ReactElement]> = [
  ['Avatar', React.createElement(Avatar, { fallback: 'AB', id: 'anchor-x' })],
  ['Progress', React.createElement(Progress, { value: 40, id: 'anchor-x' })],
  ['Separator', React.createElement(Separator, { id: 'anchor-x' })],
  ['Skeleton', React.createElement(Skeleton, { id: 'anchor-x' })],
  ['Breadcrumb', React.createElement(Breadcrumb, { items: [{ label: '홈', href: '/' }], id: 'anchor-x' })],
  ['Stepper', React.createElement(Stepper, { steps: ['a', 'b'], current: 1, id: 'anchor-x' })],
  ['Pagination', React.createElement(Pagination, { totalPages: 3, id: 'anchor-x' })],
  ['Accordion', React.createElement(Accordion, { items: [{ id: 'a', title: '제목', content: '본문' }], id: 'anchor-x' })],
  ['BottomNav', React.createElement(BottomNav, { items: [{ id: 'home', label: '홈' }], id: 'anchor-x' })],
  ['DropdownMenu', React.createElement(DropdownMenu, { trigger: '메뉴', items: [{ id: 'a', label: '항목' }], id: 'anchor-x' })],
  ['Tree', React.createElement(Tree, { data: [{ id: 'a', label: '노드' }], id: 'anchor-x' })],
  ['Calendar', React.createElement(Calendar, { id: 'anchor-x' })],
  ['Modal', React.createElement(Modal, { isOpen: true, title: '제목', id: 'anchor-x', children: '본문' })],
  ['Sheet', React.createElement(Sheet, { isOpen: true, title: '제목', id: 'anchor-x', children: '본문' })],
  ['Tooltip', React.createElement(Tooltip, { content: '설명', id: 'anchor-x', children: '대상' })],
];

describe('named-prop components carry an id anchor exactly once', () => {
  it.each(CASES)('%s renders id="anchor-x" once', (_name, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/id="anchor-x"/g)).toHaveLength(1);
  });

  it('pickDataAttrs forwards id and data-* but nothing else', () => {
    expect(pickDataAttrs({ id: 'a', 'data-testid': 't', onClick: () => {}, title: 'x' })).toEqual({
      id: 'a',
      'data-testid': 't',
    });
    expect(pickDataAttrs({ 'data-testid': 't' })).toEqual({ 'data-testid': 't' });
  });
});
