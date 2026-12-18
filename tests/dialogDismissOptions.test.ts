import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (dialog dismissal options): Offcanvas alone had
// closeOnBackdrop/closeOnEscape. Modal/Sheet/CommandPalette always
// closed on backdrop click and Escape, so a destructive confirmation
// ("정말 삭제하시겠습니까?") or a form with unsaved input could be
// dismissed by an accidental click/keypress with no way to opt out,
// and a plan could not express the requirement at all. Offcanvas's
// closeOnEscape was also missing from the manifest.
describe('dialog dismissal options (modal/sheet/command-palette/offcanvas)', () => {
  it('Modal and Sheet accept closeOnBackdrop/closeOnEscape (default true)', () => {
    for (const file of ['components/ui/Modal.tsx', 'components/ui/Sheet.tsx']) {
      const src = source(file);
      expect(src, file).toContain('closeOnBackdrop?: boolean');
      expect(src, file).toContain('closeOnEscape?: boolean');
      expect(src, file).toContain('closeOnBackdrop = true');
      expect(src, file).toContain('closeOnEscape = true');
      // Backdrop click and the focus-trap Escape both honor the opt-out.
      expect(src, file).toContain('onClick={closeOnBackdrop ? close : undefined}');
      expect(src, file).toContain('useDialogFocus(panelRef, isOpen, close, closeOnEscape)');
    }
  });

  it('CommandPalette honors both opt-outs (backdrop, trap Escape, input Escape)', () => {
    const src = source('components/ui/CommandPalette.tsx');
    expect(src).toContain('closeOnBackdrop?: boolean');
    expect(src).toContain('closeOnEscape?: boolean');
    expect(src).toContain('useDialogFocus(panelRef, open, close, closeOnEscape)');
    expect(src).toContain('onClick={closeOnBackdrop ? () => setOpen(false) : undefined}');
    expect(src).toContain("if (e.key === 'Escape' && closeOnEscape)");
  });

  it('registers closeOnBackdrop/closeOnEscape in the manifest for all four dialogs', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    for (const id of ['modal', 'sheet', 'offcanvas', 'command-palette']) {
      expect(propsOf(id), id).toEqual(
        expect.arrayContaining(['closeOnBackdrop', 'closeOnEscape']),
      );
    }
  });

  it('plan validation accepts booleans and rejects string values', () => {
    const ok = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'modal', props: { title: '삭제 확인', closeOnBackdrop: false, closeOnEscape: false } },
            { component: 'sheet', props: { title: '필터', closeOnBackdrop: false } },
            { component: 'offcanvas', props: { title: '상세', closeOnEscape: false } },
            { component: 'command-palette', props: { closeOnBackdrop: false } },
          ],
        },
      },
      manifest,
    );
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    const bad = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [{ component: 'modal', props: { closeOnBackdrop: 'false' } }],
        },
      },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });

  it('React codegen emits the opt-outs; HTML carries them as data attributes', () => {
    const plan = {
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'modal', props: { title: '삭제 확인', closeOnBackdrop: false, closeOnEscape: false } },
          { component: 'sheet', props: { title: '필터', closeOnBackdrop: false } },
        ],
      },
    } as never;
    const react = planToReactCode(plan, manifest);
    expect(react).toContain('closeOnBackdrop={false}');
    expect(react).toContain('closeOnEscape={false}');
    const html = planToHtmlCode(plan, manifest);
    expect(html).toContain('data-close-on-backdrop="false"');
    expect(html).toContain('data-close-on-escape="false"');
  });
});
