import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CommandPalette } from '../components/ui/CommandPalette';
import { Modal } from '../components/ui/Modal';
import { Offcanvas } from '../components/ui/Offcanvas';
import { Sheet } from '../components/ui/Sheet';
import { Toast, Toaster, toast, dismissToast } from '../components/ui/Toast';
import { Tooltip } from '../components/ui/Tooltip';

// Pattern audit (overlay data-* + ref): display/nav and form components
// forward data-testid / data-analytics hooks and refs to their root, but
// the overlay family destructured named props only and stayed plain
// function components — the same hooks were silently dropped and a ref
// went nowhere, so an open dialog/sheet/palette could not be located in
// tests/analytics or measured/focused through a ref. Each overlay must
// carry data-* exactly once on its panel/root element (Toast already
// spreads HTML attributes; it only lacked the ref) and forward its ref
// there. Toaster renders nothing while the queue is empty, so its hooks
// land on the region once a toast is queued.
const HOOKS = { 'data-testid': 'overlay-x', 'data-analytics': 'home' } as const;

const CASES: Array<[string, unknown, React.ReactElement]> = [
  ['Modal', Modal, React.createElement(Modal, { isOpen: true, title: '제목', children: '본문', ...HOOKS })],
  ['Sheet', Sheet, React.createElement(Sheet, { isOpen: true, title: '제목', children: '본문', ...HOOKS })],
  ['Offcanvas', Offcanvas, React.createElement(Offcanvas, { isOpen: true, title: '제목', children: '본문', ...HOOKS })],
  [
    'CommandPalette',
    CommandPalette,
    React.createElement(CommandPalette, { open: true, items: [{ id: 'a', label: '항목' }], ...HOOKS }),
  ],
  [
    'Tooltip',
    Tooltip,
    React.createElement(Tooltip, { content: '힌트', children: React.createElement('button', null, '버튼'), ...HOOKS }),
  ],
  ['Toast', Toast, React.createElement(Toast, { title: '알림', ...HOOKS })],
];

describe('overlay components pass data-* hooks through and forward refs', () => {
  it.each(CASES)('%s renders data-testid/data-analytics exactly once', (_name, _component, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/data-testid="overlay-x"/g)).toHaveLength(1);
    expect(html.match(/data-analytics="home"/g)).toHaveLength(1);
  });

  it('Toaster renders data-* hooks on its region once a toast is queued', () => {
    const id = toast('알림');
    try {
      const html = renderToStaticMarkup(React.createElement(Toaster, { ...HOOKS }));
      expect(html.match(/data-testid="overlay-x"/g)).toHaveLength(1);
      expect(html.match(/data-analytics="home"/g)).toHaveLength(1);
    } finally {
      dismissToast(id);
    }
  });

  it.each([...CASES.map(([name, component]) => [name, component] as [string, unknown]), ['Toaster', Toaster] as [string, unknown]])(
    '%s is a forwardRef component with a displayName',
    (name, component) => {
      expect(
        (component as { $$typeof?: symbol }).$$typeof,
        `${name} must accept a ref (forwardRef), not drop it`,
      ).toBe(Symbol.for('react.forward_ref'));
      expect((component as { displayName?: string }).displayName).toBe(name);
    },
  );
});
