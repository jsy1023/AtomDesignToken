import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (showCloseButton): Offcanvas/Toast register
// showCloseButton, but Modal/Sheet always render their × (even with
// closeOnBackdrop/closeOnEscape false for destructive confirmations)
// and Alert only shows × when onClose is wired, which a plan cannot
// express. A plan naming showCloseButton on any of the three was
// rejected as an unknown prop.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan showCloseButton (modal/sheet/alert)', () => {
  it('a confirmation modal/sheet without a close button survives codegen', () => {
    for (const component of ['modal', 'sheet']) {
      const r = validate(component, {
        title: '삭제할까요?', trigger: '삭제', closeOnBackdrop: false,
        closeOnEscape: false, showCloseButton: false, children: '되돌릴 수 없습니다.',
      });
      expect(r.report.ok, JSON.stringify(r.report.errors)).toBe(true);
      expect(planToReactCode(r.plan!, manifest)).toContain('showCloseButton={false}');
      expect(planToHtmlCode(r.plan!, manifest)).toContain('data-show-close-button="false"');
      expect(planToVueCode(r.plan!, manifest)).toContain('data-show-close-button="false"');
    }
  });

  it('a dismissible alert renders a real close button in HTML', () => {
    const r = validate('alert', { title: '안내', showCloseButton: true, locale: 'en' });
    expect(r.report.ok, JSON.stringify(r.report.errors)).toBe(true);
    expect(planToReactCode(r.plan!, manifest)).toContain('showCloseButton={true}');
    const html = planToHtmlCode(r.plan!, manifest);
    expect(html).toContain('atom-alert-close');
    expect(html).toContain('aria-label="Close"');
  });

  it('rejects non-boolean showCloseButton', () => {
    expect(validate('modal', { showCloseButton: 'false' }).report.ok).toBe(false);
    expect(validate('sheet', { showCloseButton: 'false' }).report.ok).toBe(false);
    expect(validate('alert', { showCloseButton: 'true' }).report.ok).toBe(false);
  });

  it('React Modal/Sheet/Alert honor showCloseButton', () => {
    const read = (f: string) => fs.readFileSync(path.join(__dirname, '..', 'components/ui', f), 'utf-8');
    expect(read('Modal.tsx')).toContain('showCloseButton = true');
    expect(read('Sheet.tsx')).toContain('showCloseButton = true');
    const alert = read('Alert.tsx');
    expect(alert).toContain('showCloseButton');
    // Alert self-dismisses when the close button is shown without onClose.
    expect(alert).toContain('setDismissed(true)');
  });
});
