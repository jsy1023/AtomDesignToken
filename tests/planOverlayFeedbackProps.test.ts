import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan overlay/feedback behavior props): Tooltip position,
// Offcanvas placement/showCloseButton, Toast showCloseButton/duration/live
// and Alert live are real component props, but none were registered in the
// manifest, so a plan rejected them as unknown props. A generated screen
// could not put a tooltip below its trigger, open a drawer from the left
// without a close button, auto-dismiss a toast, or keep a polite alert
// from interrupting a screen reader: the behavior silently reverted to
// defaults.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan overlay/feedback behavior props', () => {
  it('a bottom tooltip and a left drawer without a close button survive both codegens', () => {
    const tip = validate('tooltip', { content: '도움말', position: 'bottom', children: '?' });
    expect(tip.report.ok, JSON.stringify(tip.report.errors)).toBe(true);
    expect(planToReactCode(tip.plan!, manifest)).toContain('position="bottom"');
    expect(planToHtmlCode(tip.plan!, manifest)).toContain('data-position="bottom"');

    const drawer = validate('offcanvas', {
      title: '메뉴', trigger: '열기', placement: 'left', showCloseButton: false,
    });
    expect(drawer.report.ok, JSON.stringify(drawer.report.errors)).toBe(true);
    const react = planToReactCode(drawer.plan!, manifest);
    expect(react).toContain('placement="left"');
    expect(react).toContain('showCloseButton={false}');
    const html = planToHtmlCode(drawer.plan!, manifest);
    expect(html).toContain('data-placement="left"');
    expect(html).toContain('data-show-close-button="false"');
  });

  it('a toast keeps duration/live/showCloseButton and an alert keeps live', () => {
    const toast = validate('toast', {
      title: '저장됨', duration: 4000, live: 'polite', showCloseButton: false,
    });
    expect(toast.report.ok, JSON.stringify(toast.report.errors)).toBe(true);
    const react = planToReactCode(toast.plan!, manifest);
    expect(react).toContain('duration={4000}');
    expect(react).toContain('live="polite"');
    expect(react).toContain('showCloseButton={false}');
    const html = planToHtmlCode(toast.plan!, manifest);
    expect(html).toContain('data-duration="4000"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('data-show-close-button="false"');

    const alert = validate('alert', { title: '안내', live: 'off' });
    expect(alert.report.ok, JSON.stringify(alert.report.errors)).toBe(true);
    expect(planToReactCode(alert.plan!, manifest)).toContain('live="off"');
    expect(planToHtmlCode(alert.plan!, manifest)).toContain('aria-live="off"');
  });

  it('rejects unknown position/placement/live, non-boolean showCloseButton, negative duration', () => {
    expect(validate('tooltip', { content: 'x', position: 'left' }).report.ok).toBe(false);
    expect(validate('offcanvas', { placement: 'center' }).report.ok).toBe(false);
    expect(validate('toast', { live: 'loud' }).report.ok).toBe(false);
    expect(validate('alert', { live: 'loud' }).report.ok).toBe(false);
    expect(validate('offcanvas', { showCloseButton: 'false' }).report.ok).toBe(false);
    expect(validate('toast', { showCloseButton: 'false' }).report.ok).toBe(false);
    expect(validate('toast', { duration: -1 }).report.ok).toBe(false);
    expect(validate('toast', { duration: '4000' }).report.ok).toBe(false);
  });
});
