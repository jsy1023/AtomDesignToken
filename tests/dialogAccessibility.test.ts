import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Modal } from '../components/ui/Modal';
import { Sheet } from '../components/ui/Sheet';
import { Offcanvas } from '../components/ui/Offcanvas';

// Dialogs put role="dialog" on the full-screen overlay and named it with
// aria-label={title} while the visible <h3> title was unlinked, so the
// heading a sighted user reads was not the dialog's accessible name.
// Sheet without a title rendered no close button at all, and a dialog
// without a title had no accessible name.

function attr(html: string, name: string): string | undefined {
  return html.match(new RegExp(`${name}="([^"]+)"`))?.[1];
}

describe('dialog labelling', () => {
  it('Modal names the panel from its visible title heading', () => {
    const html = renderToStaticMarkup(
      React.createElement(Modal, { isOpen: true, onClose: () => {}, title: '삭제 확인', children: '본문' }),
    );
    const labelledBy = attr(html, 'aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h3 id="${labelledBy}"`);
    expect(html).toContain('role="dialog"');
    // The overlay wrapper must not itself be the dialog.
    expect(html.indexOf('role="dialog"')).toBeGreaterThan(html.indexOf('atom-modal-overlay'));
  });

  it('Modal without a title still has an accessible name', () => {
    const html = renderToStaticMarkup(
      React.createElement(Modal, { isOpen: true, onClose: () => {}, children: '본문' }),
    );
    expect(html).toContain('aria-label="다이얼로그"');
    expect(html).toContain('aria-label="닫기"');
  });

  it('Sheet without a title still offers a close button and a name', () => {
    const html = renderToStaticMarkup(
      React.createElement(Sheet, { isOpen: true, onClose: () => {}, children: '본문' }),
    );
    expect(html).toContain('aria-label="닫기"');
    expect(html).toContain('aria-label="다이얼로그"');
  });

  it('Sheet names the panel from its visible title heading', () => {
    const html = renderToStaticMarkup(
      React.createElement(Sheet, { isOpen: true, onClose: () => {}, title: '필터', children: '본문' }),
    );
    const labelledBy = attr(html, 'aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h3 id="${labelledBy}"`);
  });

  it('two dialogs get distinct title ids', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(Modal, { isOpen: true, onClose: () => {}, title: '하나', children: 'a' }),
        React.createElement(Modal, { isOpen: true, onClose: () => {}, title: '둘', children: 'b' }),
      ),
    );
    const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('Offcanvas links title and description to the panel', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Offcanvas,
        { isOpen: true, onClose: () => {}, title: '설정', description: '계정 설정을 바꿉니다', children: '본문' },
      ),
    );
    const labelledBy = attr(html, 'aria-labelledby');
    const describedBy = attr(html, 'aria-describedby');
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h3 id="${labelledBy}"`);
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`<p id="${describedBy}"`);
  });
});
