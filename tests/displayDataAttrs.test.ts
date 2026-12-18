import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Avatar } from '../components/ui/Avatar';
import { BottomNav } from '../components/ui/BottomNav';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Calendar } from '../components/ui/Calendar';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Pagination } from '../components/ui/Pagination';
import { Progress } from '../components/ui/Progress';
import { Separator } from '../components/ui/Separator';
import { Skeleton } from '../components/ui/Skeleton';
import { Stepper } from '../components/ui/Stepper';
import { Tree } from '../components/ui/Tree';

// Pattern audit (display/nav data-* + ref): Badge/Card/Table/Tabs and the
// form controls spread HTML attributes or forward a ref, so data-testid /
// data-analytics hooks and scroll-into-view refs work. The twelve
// named-prop display/navigation components destructured only named props
// and were plain function components: the same hooks were silently dropped
// and a ref went nowhere (React 18 warns, React 19 ignores), so a screen
// could not be located in tests/analytics or scrolled to once it used an
// Avatar/Progress/Pagination/... Each component must carry data-* exactly
// once on its root element and forward its ref there.
const HOOKS = { 'data-testid': 'block-x', 'data-analytics': 'home' } as const;

const CASES: Array<[string, unknown, React.ReactElement]> = [
  ['Avatar', Avatar, React.createElement(Avatar, { fallback: 'AB', ...HOOKS })],
  ['Progress', Progress, React.createElement(Progress, { value: 40, ...HOOKS })],
  ['Separator', Separator, React.createElement(Separator, { ...HOOKS })],
  ['Skeleton', Skeleton, React.createElement(Skeleton, { ...HOOKS })],
  [
    'Breadcrumb',
    Breadcrumb,
    React.createElement(Breadcrumb, { items: [{ label: '홈', href: '/' }, { label: '현재' }], ...HOOKS }),
  ],
  ['Stepper', Stepper, React.createElement(Stepper, { steps: ['a', 'b'], current: 1, ...HOOKS })],
  ['Pagination', Pagination, React.createElement(Pagination, { totalPages: 3, ...HOOKS })],
  [
    'Accordion',
    Accordion,
    React.createElement(Accordion, { items: [{ id: 'a', title: '제목', content: '본문' }], ...HOOKS }),
  ],
  [
    'BottomNav',
    BottomNav,
    React.createElement(BottomNav, { items: [{ id: 'home', label: '홈' }], ...HOOKS }),
  ],
  [
    'DropdownMenu',
    DropdownMenu,
    React.createElement(DropdownMenu, { trigger: '메뉴', items: [{ id: 'a', label: '항목' }], ...HOOKS }),
  ],
  ['Tree', Tree, React.createElement(Tree, { data: [{ id: 'a', label: '노드' }], ...HOOKS })],
  ['Calendar', Calendar, React.createElement(Calendar, { ...HOOKS })],
];

describe('display/nav components pass data-* hooks through and forward refs', () => {
  it.each(CASES)('%s renders data-testid/data-analytics exactly once', (_name, _component, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/data-testid="block-x"/g)).toHaveLength(1);
    expect(html.match(/data-analytics="home"/g)).toHaveLength(1);
  });

  it.each(CASES)('%s is a forwardRef component with a displayName', (name, component) => {
    expect(
      (component as { $$typeof?: symbol }).$$typeof,
      `${name} must accept a ref (forwardRef), not drop it`,
    ).toBe(Symbol.for('react.forward_ref'));
    expect((component as { displayName?: string }).displayName).toBe(name);
  });
});
