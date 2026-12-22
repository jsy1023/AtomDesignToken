import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (group field messages in static codegen): single form
// controls carry error/helperText into HTML/Vue as a message element
// wired with aria-invalid/aria-describedby, but the group controls
// (radio, rating, toggle-group) dropped the message entirely — a plan
// that validated with an error generated a static screen with no error
// text and no invalid marking. Radio also dropped its aria-label and
// native required, and Checkbox dropped its description.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlVue(root: unknown): string[] {
  const { plan, report } = validateCompositionRequest({ root }, manifest);
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)];
}

describe('plan group field messages in HTML/Vue codegen', () => {
  it('radio keeps aria-label, error message, and native required', () => {
    for (const code of htmlVue({
      component: 'radio',
      props: {
        'aria-label': '배송 방법',
        'aria-describedby': 'shipping-note',
        options: 'fast:빠른 배송, slow:일반 배송',
        name: 'shipping',
        required: true,
        error: '배송 방법을 선택하세요',
      },
    })) {
      expect(code).toContain('aria-label="배송 방법"');
      expect(code).toContain('aria-invalid="true"');
      expect(code).toContain('배송 방법을 선택하세요');
      const describedBy = /aria-describedby="([^"]+)"/.exec(code)?.[1] ?? '';
      expect(describedBy).toContain('shipping-note');
      const messageId = describedBy.split(' ').find((id) => id.endsWith('-message'));
      expect(messageId).toBeTruthy();
      expect(code).toContain(`id="${messageId}"`);
      // Native required on the radios: aria-required alone lets the
      // static form submit with no choice made.
      expect(code.match(/type="radio"[^>]* required/g)).toHaveLength(2);
    }
  });

  it('rating and toggle-group keep helper/error, required, and describedby', () => {
    for (const code of htmlVue({
      component: 'rating',
      props: { label: '평점', defaultValue: 3, required: true, helperText: '별을 눌러 평가하세요' },
    })) {
      expect(code).toContain('aria-required="true"');
      expect(code).toContain('별을 눌러 평가하세요');
      expect(code).toMatch(/aria-describedby="[^"]*-message"/);
      expect(code).toContain('atom-rating-label');
    }
    for (const code of htmlVue({
      component: 'toggle-group',
      props: {
        label: '정렬',
        options: 'new:최신순, old:오래된순',
        required: true,
        error: '정렬 방식을 선택하세요',
      },
    })) {
      expect(code).toContain('aria-required="true"');
      expect(code).toContain('aria-invalid="true"');
      expect(code).toContain('정렬 방식을 선택하세요');
      expect(code).toMatch(/aria-describedby="[^"]*-message"/);
    }
  });

  it('checkbox keeps its description, wired via aria-describedby', () => {
    for (const code of htmlVue({
      component: 'checkbox',
      props: { label: '약관 동의', description: '필수 약관에 동의합니다', helperText: '언제든 철회할 수 있어요' },
    })) {
      expect(code).toContain('필수 약관에 동의합니다');
      expect(code).toContain('atom-checkbox-description');
      const describedBy = /aria-describedby="([^"]+)"/.exec(code)?.[1] ?? '';
      const descriptionId = describedBy.split(' ').find((id) => id.endsWith('-description'));
      expect(descriptionId).toBeTruthy();
      expect(code).toContain(`id="${descriptionId}"`);
      expect(describedBy).toContain('-message');
    }
  });

  it('reserves the checkbox description/error derived ids in validation', () => {
    const { report } = validateCompositionRequest({
      root: {
        component: 'container',
        children: [
          { component: 'checkbox', props: { id: 'agree', label: '동의', description: '설명', error: '오류' } },
          { component: 'section', props: { id: 'agree-description' } },
        ],
      },
    }, manifest);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === 'duplicate-id')).toBe(true);
  });
});
