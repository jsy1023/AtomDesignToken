import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Modal } from '../components/ui/Modal';
import { Offcanvas } from '../components/ui/Offcanvas';
import { Sheet } from '../components/ui/Sheet';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Modal/Sheet/Offcanvas required isOpen+onClose, so generated screens
// emitted isOpen={false} with a no-op onClose: the dialog could never
// open. They now run uncontrolled with a built-in trigger button.
describe('dialog uncontrolled mode', () => {
  it('Modal with only a trigger renders the open button, panel closed', () => {
    const html = renderToStaticMarkup(
      React.createElement(Modal, { trigger: '삭제', title: '확인', children: '정말 삭제할까요?' }),
    );
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('삭제');
    expect(html).not.toContain('role="dialog"');
  });

  it('defaultIsOpen opens without parent state; controlled isOpen still wins', () => {
    const open = renderToStaticMarkup(
      React.createElement(Modal, { defaultIsOpen: true, title: '확인', children: '내용' }),
    );
    expect(open).toContain('role="dialog"');
    const controlledClosed = renderToStaticMarkup(
      React.createElement(Sheet, { isOpen: false, defaultIsOpen: true, title: '필터', children: '내용' }),
    );
    expect(controlledClosed).not.toContain('role="dialog"');
    const sheetOpen = renderToStaticMarkup(
      React.createElement(Sheet, { defaultIsOpen: true, trigger: '필터 열기', title: '필터', children: '내용' }),
    );
    expect(sheetOpen).toContain('role="dialog"');
    expect(sheetOpen).toContain('aria-expanded="true"');
  });

  it('Offcanvas trigger renders in overlay mode, panel starts closed', () => {
    const html = renderToStaticMarkup(
      React.createElement(Offcanvas, { trigger: '메뉴', title: '메뉴', children: '항목' }),
    );
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).not.toContain('role="dialog"');
  });

  it('close paths update internal state only when uncontrolled', () => {
    for (const file of ['Modal.tsx', 'Sheet.tsx', 'Offcanvas.tsx']) {
      const src = fs.readFileSync(path.join(process.cwd(), 'components/ui', file), 'utf-8');
      expect(src, file).toContain('if (isOpenProp === undefined) setUncontrolledOpen(next);');
      expect(src, file).toContain('onOpenChange?.(next);');
      expect(src, file).not.toContain('onClick={onClose}');
    }
  });

  it('generated dialog code has a trigger, not a dead isOpen={false}', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const { plan, report } = validateCompositionRequest(
      {
        id: 'dialogs',
        root: {
          component: 'container',
          children: [
            { component: 'modal', props: { title: '확인', trigger: '삭제' }, children: [{ component: 'badge', props: { children: '정말 삭제할까요?' } }] },
            { component: 'sheet', props: { title: '필터' }, children: [{ component: 'badge', props: { children: '옵션' } }] },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('trigger="삭제"');
    expect(code).toContain('<Sheet title="필터" trigger="열기">');
    expect(code).not.toContain('isOpen={false}');
  });
});
