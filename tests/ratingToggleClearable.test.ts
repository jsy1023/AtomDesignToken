import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (selection clear): Input/Select/Combobox/DatePicker have
// clearable, but Rating and ToggleGroup do not — in a filter bar, once a
// minimum rating or a segment is picked there is no way back to "no
// filter" without an external reset button, and a plan cannot express
// clearing, so generated filter screens lose it. ToggleGroup also had no
// locale prop, so a clear label could not follow the project language.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const options = [{ value: 'all', label: '전체' }, { value: 'open', label: '진행 중' }];

describe('rating/toggle-group clearable', () => {
  it('renders a labelled clear button when a value is present', () => {
    const rating = renderToStaticMarkup(
      React.createElement(Rating, { label: '최소 평점', defaultValue: 4, clearable: true }),
    );
    expect(rating).toContain('aria-label="선택 지우기"');
    const toggle = renderToStaticMarkup(
      React.createElement(ToggleGroup, { label: '상태', options, defaultValue: 'open', clearable: true }),
    );
    expect(toggle).toContain('aria-label="선택 지우기"');
  });

  it('hides the button while empty, disabled, readOnly or not clearable', () => {
    for (const props of [
      { label: '최소 평점', clearable: true },
      { label: '최소 평점', defaultValue: 4, clearable: true, disabled: true },
      { label: '최소 평점', defaultValue: 4, clearable: true, readOnly: true },
      { label: '최소 평점', defaultValue: 4 },
    ]) {
      expect(renderToStaticMarkup(React.createElement(Rating, props))).not.toContain('선택 지우기');
    }
    for (const props of [
      { label: '상태', options, clearable: true },
      { label: '상태', options, defaultValue: 'open', clearable: true, disabled: true },
      { label: '상태', options, defaultValue: 'open', clearable: true, readOnly: true },
      { label: '상태', options, defaultValue: 'open' },
    ]) {
      expect(renderToStaticMarkup(React.createElement(ToggleGroup, props))).not.toContain('선택 지우기');
    }
  });

  it('clear label follows locale on both', () => {
    const rating = renderToStaticMarkup(
      React.createElement(Rating, { label: 'Min rating', defaultValue: 4, clearable: true, locale: 'en' }),
    );
    expect(rating).toContain('aria-label="Clear selection"');
    const toggle = renderToStaticMarkup(
      React.createElement(ToggleGroup, { label: '状態', options, defaultValue: 'open', clearable: true, locale: 'ja' }),
    );
    expect(toggle).toContain('aria-label="選択をクリア"');
  });

  it('plan clearable/locale validate and survive both codegens', () => {
    for (const [component, props] of [
      ['rating', { label: '최소 평점', defaultValue: 4, clearable: true, locale: 'en' }],
      ['toggle-group', { label: '상태', options: 'all:전체, open:진행 중', defaultValue: 'open', clearable: true, locale: 'ja' }],
    ] as const) {
      const result = validateCompositionRequest({ root: { component, props } }, manifest);
      expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
      expect(planToReactCode(result.plan!, manifest)).toContain('clearable={true}');
      expect(planToHtmlCode(result.plan!, manifest)).toContain('data-clearable="true"');
    }
  });

  it('plan rejects non-boolean clearable and unknown locale', () => {
    for (const [component, props] of [
      ['rating', { clearable: 'yes' }],
      ['toggle-group', { clearable: 'yes' }],
      ['toggle-group', { locale: 'fr' }],
    ] as const) {
      const result = validateCompositionRequest({ root: { component, props } }, manifest);
      expect(result.report.errors.length).toBeGreaterThan(0);
    }
  });
});
