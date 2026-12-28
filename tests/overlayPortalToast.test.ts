import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { lockBodyScroll } from '../components/ui/keyboardNav';
import { toast, dismissToast, getToastSnapshot, subscribeToasts } from '../components/ui/Toast';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';

const read = (f: string) =>
  fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

/**
 * Phase 3 overlay hardening. Before this slice:
 * - Modal/Sheet/Offcanvas rendered inline, so an ancestor with
 *   transform/filter/overflow broke their fixed positioning and
 *   stacking (no Portal).
 * - Each dialog captured body overflow independently: closing the
 *   outer of two nested dialogs restored scrolling while the inner
 *   was still open, and the disappearing scrollbar shifted layout.
 * - useDialogFocus depended on the inline onClose identity, so any
 *   parent re-render re-ran the effect and yanked focus back to the
 *   first focusable element.
 * - Escape closed every open dialog at once (nested dialogs too).
 * - Toast had no imperative toast() / <Toaster /> API.
 */
describe('overlay portal + scroll lock + imperative toast', () => {
  afterEach(() => {
    for (const item of [...getToastSnapshot()]) dismissToast(item.id);
    delete (globalThis as Record<string, unknown>).document;
    delete (globalThis as Record<string, unknown>).window;
  });

  it.each(['Modal.tsx', 'Sheet.tsx', 'Offcanvas.tsx', 'CommandPalette.tsx'])(
    '%s renders its overlay through OverlayPortal',
    (file) => {
      const s = read(file);
      expect(s).toContain("from './overlay'");
      expect(s).toContain('<OverlayPortal>');
    },
  );

  it('overlay support module portals to document.body and is registered for add', () => {
    const s = read('overlay.ts');
    expect(s).toContain('createPortal');
    expect(s).toContain('document.body');
    // Support-module list lives in uiSupportModules (shared with the
    // reserved-id guard) and is re-exported as SUPPORT_MODULES.
    expect(SUPPORT_MODULES).toContain('overlay.ts');
  });

  it('scroll lock is reference-counted across nested dialogs', () => {
    const body = { style: { overflow: '', paddingRight: '' } };
    (globalThis as Record<string, unknown>).document = {
      body,
      documentElement: { clientWidth: 1000 },
    };
    (globalThis as Record<string, unknown>).window = { innerWidth: 1015 };

    const releaseOuter = lockBodyScroll();
    expect(body.style.overflow).toBe('hidden');
    // Scrollbar width compensated so the page does not shift.
    expect(body.style.paddingRight).toBe('15px');

    const releaseInner = lockBodyScroll();
    releaseOuter();
    // Inner dialog still open: still locked.
    expect(body.style.overflow).toBe('hidden');
    releaseInner();
    expect(body.style.overflow).toBe('');
    expect(body.style.paddingRight).toBe('');
    // Double release is a no-op.
    releaseInner();
    expect(body.style.overflow).toBe('');
  });

  it('dialog focus effect does not depend on onClose identity and Escape is topmost-only', () => {
    const s = read('keyboardNav.ts');
    expect(s).toContain('onCloseRef');
    expect(s).toContain('isTopmostDialog');
    expect(s).not.toContain('[panelRef, isOpen, onClose, closeOnEscape]');
  });

  it('imperative toast() queues, notifies subscribers, and dismisses by id', () => {
    let notifications = 0;
    const unsubscribe = subscribeToasts(() => { notifications += 1; });
    const id = toast({ title: '저장됨', variant: 'success' });
    const id2 = toast.success('완료');
    const items = getToastSnapshot();
    expect(items.map((i) => i.id)).toEqual([id, id2]);
    expect(items[0].variant).toBe('success');
    expect(items[1].title).toBe('완료');
    expect(notifications).toBeGreaterThanOrEqual(2);
    dismissToast(id);
    expect(getToastSnapshot().map((i) => i.id)).toEqual([id2]);
    unsubscribe();
  });

  it('Toaster renders queued toasts in a portal region above dialogs', () => {
    const s = read('Toast.tsx');
    expect(s).toContain('export const Toaster');
    expect(s).toContain('atom-toaster');
    const css = fs.readFileSync(
      path.join(process.cwd(), 'css/base/surfaces.css'),
      'utf-8',
    );
    expect(css).toContain('.atom-toaster');
  });
});
