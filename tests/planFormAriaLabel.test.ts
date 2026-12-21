// Pattern audit (plan aria-label for form controls): select/combobox/
// date-picker/switch/slider/token-select/radio registered aria-label,
// but input/textarea/checkbox/toggle-group/rating did not — a plan
// search box or filter toggle with no visible label could not be named
// for assistive tech (validation rejected aria-label), and React
// Rating/ToggleGroup had no aria-label prop at all, so the radiogroup
// name could only come from the visible label.
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan() {
  const { plan, report } = validateCompositionRequest({
    id: 'form-names-demo',
    name: 'Form names demo',
    root: {
      component: 'section',
      props: { 'aria-label': '필터' },
      children: [
        { component: 'input', props: { 'aria-label': '검색어', placeholder: '검색' } },
        { component: 'textarea', props: { 'aria-label': '메모' } },
        { component: 'checkbox', props: { 'aria-label': '전체 선택' } },
        { component: 'toggle-group', props: { 'aria-label': '정렬 방식', options: 'new:최신순, old:오래된순' } },
        { component: 'rating', props: { 'aria-label': '만족도' } },
      ],
    },
  }, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan aria-label names label-less form controls in every codegen format', () => {
  it('react passes the names through', () => {
    const code = planToReactCode(validPlan(), manifest);
    for (const name of ['검색어', '메모', '전체 선택', '정렬 방식', '만족도']) {
      expect(code).toContain(`aria-label="${name}"`);
    }
  });

  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s puts the names on the native control / group role', (_format, emit) => {
    const code = emit(validPlan(), manifest);
    expect(code).toMatch(/<input[^>]*aria-label="검색어"/);
    expect(code).toMatch(/<textarea[^>]*aria-label="메모"/);
    expect(code).toMatch(/<input[^>]*type="checkbox"[^>]*aria-label="전체 선택"|<input[^>]*aria-label="전체 선택"[^>]*type="checkbox"/);
    expect(code).toMatch(/role="group" aria-label="정렬 방식"/);
    expect(code).toMatch(/role="radiogroup" aria-label="만족도"/);
  });

  it('react Rating/ToggleGroup radiogroup takes aria-label over the visible label', () => {
    const rating = renderToStaticMarkup(
      React.createElement(Rating, { label: '별점', 'aria-label': '만족도' } as never),
    );
    expect(rating).toContain('role="radiogroup"');
    expect(rating).toContain('aria-label="만족도"');
    const toggle = renderToStaticMarkup(
      React.createElement(ToggleGroup, {
        label: '정렬', 'aria-label': '정렬 방식',
        options: [{ value: 'new', label: '최신순' }],
      } as never),
    );
    expect(toggle).toContain('role="radiogroup"');
    expect(toggle).toContain('aria-label="정렬 방식"');
  });
});
