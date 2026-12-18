import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../components/ui/Textarea';
import { TokenSelect } from '../components/ui/TokenSelect';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (clearable finish): Input/Select/Combobox/DatePicker/
// Rating/ToggleGroup have clearable, but Textarea and TokenSelect do not —
// in a filter/search form there is no way back to the empty state without
// a hand-built external reset, and a plan cannot express clearing, so
// generated screens lose it. TokenSelect is single-value (string), so
// clearing means onChange(''), like Select.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const options = [
  { id: '--atom-palette-blue-500', name: 'Blue 500', value: '#3b82f6', family: 'blue' },
  { id: '--atom-palette-rose-500', name: 'Rose 500', value: '#f43f5e', family: 'rose' },
];

describe('textarea/token-select clearable', () => {
  it('renders a labelled clear button when a value is present', () => {
    const textarea = renderToStaticMarkup(
      React.createElement(Textarea, { label: '메모 필터', defaultValue: '긴 메모', clearable: true }),
    );
    expect(textarea).toContain('aria-label="입력 지우기"');
    const tokenSelect = renderToStaticMarkup(
      React.createElement(TokenSelect, {
        label: '브랜드 토큰', options, defaultValue: '--atom-palette-blue-500', clearable: true,
      }),
    );
    expect(tokenSelect).toContain('aria-label="선택 지우기"');
  });

  it('hides the button while empty, disabled, readOnly or not clearable', () => {
    for (const props of [
      { label: '메모 필터', clearable: true },
      { label: '메모 필터', defaultValue: '메모', clearable: true, disabled: true },
      { label: '메모 필터', defaultValue: '메모', clearable: true, readOnly: true },
      { label: '메모 필터', defaultValue: '메모' },
    ]) {
      expect(renderToStaticMarkup(React.createElement(Textarea, props))).not.toContain('입력 지우기');
    }
    for (const props of [
      { label: '브랜드 토큰', options, clearable: true },
      { label: '브랜드 토큰', options, defaultValue: '--atom-palette-blue-500', clearable: true, disabled: true },
      { label: '브랜드 토큰', options, defaultValue: '--atom-palette-blue-500', clearable: true, readOnly: true },
      { label: '브랜드 토큰', options, defaultValue: '--atom-palette-blue-500' },
    ]) {
      expect(renderToStaticMarkup(React.createElement(TokenSelect, props))).not.toContain('선택 지우기');
    }
  });

  it('clear label follows locale on both', () => {
    const textarea = renderToStaticMarkup(
      React.createElement(Textarea, { label: 'Memo filter', defaultValue: 'memo', clearable: true, locale: 'en' }),
    );
    expect(textarea).toContain('aria-label="Clear input"');
    const tokenSelect = renderToStaticMarkup(
      React.createElement(TokenSelect, {
        label: 'ブランドトークン', options, defaultValue: '--atom-palette-blue-500', clearable: true, locale: 'ja',
      }),
    );
    expect(tokenSelect).toContain('aria-label="選択をクリア"');
  });

  it('plan clearable validates and survives React/HTML/Vue codegen', () => {
    for (const [component, props] of [
      ['textarea', { label: '메모 필터', defaultValue: '메모', clearable: true }],
      ['token-select', { label: '브랜드 토큰', defaultValue: '--atom-palette-blue-500', clearable: true }],
    ] as const) {
      const result = validateCompositionRequest({ root: { component, props } }, manifest);
      expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
      expect(planToReactCode(result.plan!, manifest)).toContain('clearable={true}');
      expect(planToHtmlCode(result.plan!, manifest)).toContain('data-clearable="true"');
      expect(planToVueCode(result.plan!, manifest)).toContain('data-clearable="true"');
    }
  });

  it('plan rejects non-boolean clearable', () => {
    for (const component of ['textarea', 'token-select'] as const) {
      const result = validateCompositionRequest(
        { root: { component, props: { clearable: 'yes' } } }, manifest,
      );
      expect(result.report.errors.length).toBeGreaterThan(0);
    }
  });
});
