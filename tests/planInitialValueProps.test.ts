import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan initial values): every form control takes an
// uncontrolled initial value (defaultValue / defaultChecked), but none
// were registered in the manifest, so a plan rejected them as unknown
// props. An edit form — the most common generated screen — could not
// prefill the current name, keep the saved option selected, or start a
// switch on: everything generated blank/default.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan initial value props', () => {
  it('text-like defaults survive both codegens', () => {
    const input = validate('input', { label: '이름', name: 'name', defaultValue: '홍길동' });
    expect(input.report.ok, JSON.stringify(input.report.errors)).toBe(true);
    expect(planToReactCode(input.plan!, manifest)).toContain('defaultValue="홍길동"');
    expect(planToHtmlCode(input.plan!, manifest)).toContain('value="홍길동"');

    const area = validate('textarea', { label: '소개', defaultValue: '안녕하세요' });
    expect(area.report.ok, JSON.stringify(area.report.errors)).toBe(true);
    expect(planToReactCode(area.plan!, manifest)).toContain('defaultValue="안녕하세요"');
    expect(planToHtmlCode(area.plan!, manifest)).toContain('>안녕하세요</textarea>');

    const date = validate('date-picker', { label: '생일', defaultValue: '2026-12-25' });
    expect(date.report.ok, JSON.stringify(date.report.errors)).toBe(true);
    expect(planToReactCode(date.plan!, manifest)).toContain('defaultValue="2026-12-25"');
    expect(planToHtmlCode(date.plan!, manifest)).toContain('value="2026-12-25"');
  });

  it('option defaults mark the saved choice in both codegens', () => {
    const select = validate('select', {
      label: '등급', options: 'basic:기본, pro:프로', defaultValue: 'pro',
    });
    expect(select.report.ok, JSON.stringify(select.report.errors)).toBe(true);
    expect(planToReactCode(select.plan!, manifest)).toContain('defaultValue="pro"');
    expect(planToHtmlCode(select.plan!, manifest)).toContain('<option value="pro" selected>');

    const radio = validate('radio', {
      name: 'plan', options: 'basic:기본, pro:프로', defaultValue: 'pro',
    });
    expect(radio.report.ok, JSON.stringify(radio.report.errors)).toBe(true);
    expect(planToHtmlCode(radio.plan!, manifest)).toContain('value="pro" checked');

    const toggle = validate('toggle-group', {
      label: '보기', name: 'view', options: 'list:목록, grid:격자', defaultValue: 'grid',
    });
    expect(toggle.report.ok, JSON.stringify(toggle.report.errors)).toBe(true);
    const toggleHtml = planToHtmlCode(toggle.plan!, manifest);
    expect(toggleHtml).toContain('aria-pressed="true" data-value="grid"');
    expect(toggleHtml).toContain('name="view" value="grid"');

    const combo = validate('combobox', {
      label: '도시', options: 'seoul:서울, busan:부산', defaultValue: 'seoul',
    });
    expect(combo.report.ok, JSON.stringify(combo.report.errors)).toBe(true);
    expect(planToReactCode(combo.plan!, manifest)).toContain('defaultValue="seoul"');

    const token = validate('token-select', { label: '색상', defaultValue: 'color.primary' });
    expect(token.report.ok, JSON.stringify(token.report.errors)).toBe(true);
    expect(planToHtmlCode(token.plan!, manifest)).toContain('value="color.primary"');
  });

  it('numeric and checked defaults survive both codegens', () => {
    const slider = validate('slider', { label: '볼륨', name: 'volume', min: 0, max: 10, defaultValue: 7 });
    expect(slider.report.ok, JSON.stringify(slider.report.errors)).toBe(true);
    expect(planToReactCode(slider.plan!, manifest)).toContain('defaultValue={7}');
    expect(planToHtmlCode(slider.plan!, manifest)).toContain('value="7"');

    const rating = validate('rating', { label: '평점', name: 'score', max: 5, defaultValue: 4 });
    expect(rating.report.ok, JSON.stringify(rating.report.errors)).toBe(true);
    const ratingHtml = planToHtmlCode(rating.plan!, manifest);
    expect(ratingHtml).toContain('aria-checked="true" aria-label="4 / 5"');
    expect(ratingHtml).toContain('name="score" value="4"');

    const sw = validate('switch', { label: '알림', name: 'notify', defaultChecked: true });
    expect(sw.report.ok, JSON.stringify(sw.report.errors)).toBe(true);
    expect(planToReactCode(sw.plan!, manifest)).toContain('defaultChecked={true}');
    expect(planToHtmlCode(sw.plan!, manifest)).toContain('checked');

    const box = validate('checkbox', { label: '동의', defaultChecked: true });
    expect(box.report.ok, JSON.stringify(box.report.errors)).toBe(true);
    expect(planToHtmlCode(box.plan!, manifest)).toContain('checked');
  });

  it('rejects defaults the control cannot hold', () => {
    // Wrong types would emit JSX that does not typecheck.
    expect(validate('input', { defaultValue: 42 }).report.ok).toBe(false);
    expect(validate('switch', { defaultChecked: 'true' }).report.ok).toBe(false);
    expect(validate('slider', { defaultValue: '7' }).report.ok).toBe(false);
    // A default naming no option (or a disabled one) silently selects
    // nothing in the generated screen.
    expect(validate('select', { options: 'basic:기본', defaultValue: 'pro' }).report.ok).toBe(false);
    expect(validate('radio', { options: 'disabled:pro:프로, basic:기본', defaultValue: 'pro' }).report.ok).toBe(false);
    expect(validate('toggle-group', { options: 'list:목록', defaultValue: 'grid' }).report.ok).toBe(false);
    // Combobox typing only filters the listbox — a half-typed query is
    // discarded on blur and never becomes the value — so a default
    // naming no (enabled) option shows an empty input while the hidden
    // form field still submits that invisible value.
    expect(validate('combobox', { options: '10:10시, 11:11시', defaultValue: '12' }).report.ok).toBe(false);
    expect(validate('combobox', { options: 'disabled:10:10시, 11:11시', defaultValue: '10' }).report.ok).toBe(false);
    // '' is the combobox's deliberate no-selection state (clear fires
    // onChange('')), so it stays valid.
    expect(validate('combobox', { options: '10:10시, 11:11시', defaultValue: '' }).report.ok).toBe(true);
    // Out-of-range numeric/date defaults get clamped to a different
    // screen than the plan asked for.
    expect(validate('slider', { min: 0, max: 10, defaultValue: 11 }).report.ok).toBe(false);
    // A slider default off the step grid is snapped by the native range
    // input (5 -> 6 at step 3, even max 10 -> 9) while the value display
    // keeps showing the planned number: shown != submitted.
    const offGrid = validate('slider', { min: 0, max: 10, step: 3, defaultValue: 5 });
    expect(offGrid.report.ok).toBe(false);
    expect(offGrid.report.errors[0].message).toContain('step');
    expect(validate('slider', { min: 0, max: 10, step: 3, defaultValue: 10 }).report.ok).toBe(false);
    expect(validate('slider', { min: 1, max: 10, step: 3, defaultValue: 7 }).report.ok).toBe(true);
    expect(validate('slider', { min: 0, max: 1, step: 0.1, defaultValue: 0.3 }).report.ok).toBe(true);
    expect(validate('rating', { max: 5, defaultValue: 6 }).report.ok).toBe(false);
    expect(validate('date-picker', { defaultValue: '2026-02-30' }).report.ok).toBe(false);
    expect(validate('date-picker', { min: '2026-12-01', defaultValue: '2026-11-30' }).report.ok).toBe(false);
  });
});
