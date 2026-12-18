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

// Pattern audit (numeric plan props): calendar ranges got coherence
// checks (inverted min/max, selected outside the range), but the numeric
// components did not. A plan could validate with currentPage 9 of 3,
// progress 150/100, slider min 50 max 10 step 0, or stepper current 7 of
// 2 steps — and slider min/step plus textarea rows/maxLength were not
// even type-checked, so min="0" step="다섯" generated JSX that does not
// typecheck. Textarea rows was also dropped from React codegen by the
// table rows skip, so a validated rows=5 never reached the screen.
function planOf(root: Record<string, unknown>) {
  return validateCompositionRequest({ id: 'numeric', root }, manifest);
}

describe('numeric plan prop validation', () => {
  it('type-checks slider min/step and textarea rows/maxLength', () => {
    expect(planOf({ component: 'slider', props: { label: '음량', min: '0' } }).report.ok).toBe(false);
    expect(planOf({ component: 'slider', props: { label: '음량', step: '다섯' } }).report.ok).toBe(false);
    expect(planOf({ component: 'slider', props: { label: '음량', step: 0 } }).report.ok).toBe(false);
    expect(planOf({ component: 'textarea', props: { label: '소개', rows: '다섯' } }).report.ok).toBe(false);
    expect(planOf({ component: 'textarea', props: { label: '소개', maxLength: '백' } }).report.ok).toBe(false);
    expect(planOf({ component: 'textarea', props: { label: '소개', rows: 0 } }).report.ok).toBe(false);
    // Negative slider min is a real range (temperature), fractional step too.
    expect(planOf({ component: 'slider', props: { label: '온도', min: -10, max: 40, step: 0.5 } }).report.ok).toBe(true);
  });

  it('rejects pagination currentPage beyond totalPages (default 5)', () => {
    const bad = planOf({ component: 'pagination', props: { totalPages: 3, currentPage: 9 } });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('currentPage');
    expect(planOf({ component: 'pagination', props: { currentPage: 9 } }).report.ok).toBe(false);
    expect(planOf({ component: 'pagination', props: { totalPages: 3, currentPage: 3 } }).report.ok).toBe(true);
  });

  it('rejects progress value beyond max (default 100)', () => {
    expect(planOf({ component: 'progress', props: { value: 150, max: 100 } }).report.ok).toBe(false);
    expect(planOf({ component: 'progress', props: { value: 150 } }).report.ok).toBe(false);
    expect(planOf({ component: 'progress', props: { value: 100, max: 100 } }).report.ok).toBe(true);
    expect(planOf({ component: 'progress', props: { value: 3, max: 5 } }).report.ok).toBe(true);
  });

  it('rejects an inverted slider range', () => {
    const bad = planOf({ component: 'slider', props: { label: '음량', min: 50, max: 10 } });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('min');
    expect(planOf({ component: 'slider', props: { label: '음량', min: 150 } }).report.ok).toBe(false);
    expect(planOf({ component: 'slider', props: { label: '음량', min: 0, max: 10, step: 2 } }).report.ok).toBe(true);
  });

  it('rejects stepper current beyond the step count (length = all done)', () => {
    const bad = planOf({ component: 'stepper', props: { children: '장바구니 / 결제', current: 7 } });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('current');
    expect(planOf({ component: 'stepper', props: { children: '장바구니 / 결제', current: 2 } }).report.ok).toBe(true);
    expect(planOf({ component: 'stepper', props: { children: '장바구니 / 결제', current: 1 } }).report.ok).toBe(true);
  });

  it('textarea rows reaches React and HTML code', () => {
    const { plan, report } = planOf({ component: 'textarea', props: { label: '소개', rows: 5, maxLength: 200 } });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('rows={5}');
    expect(planToHtmlCode(plan!, manifest)).toContain('rows="5"');
  });
});
