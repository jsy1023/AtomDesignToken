import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DatePicker } from '../components/ui/DatePicker';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (selection clear): Input, Select and Combobox have
// clearable, but DatePicker does not — once a date is picked there is no
// in-field way back to empty (the native clear affordance is missing in
// some browsers), filter bars hand-roll an external reset, and a plan
// cannot express clearing, so generated filter screens lose it. DatePicker
// also had no locale prop, so the clear label could not follow the project
// language.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('date-picker clearable', () => {
  it('renders a labelled clear button when a value is present', () => {
    const html = renderToStaticMarkup(
      React.createElement(DatePicker, { label: '시작일', defaultValue: '2026-12-18', clearable: true }),
    );
    expect(html).toContain('aria-label="날짜 지우기"');
    expect(html).toContain('atom-field-action');
  });

  it('hides the button while empty, disabled, readOnly or not clearable', () => {
    for (const props of [
      { label: '시작일', clearable: true },
      { label: '시작일', defaultValue: '2026-12-18', clearable: true, disabled: true },
      { label: '시작일', defaultValue: '2026-12-18', clearable: true, readOnly: true },
      { label: '시작일', defaultValue: '2026-12-18' },
    ]) {
      const html = renderToStaticMarkup(React.createElement(DatePicker, props));
      expect(html).not.toContain('날짜 지우기');
    }
  });

  it('clear label follows locale', () => {
    const en = renderToStaticMarkup(
      React.createElement(DatePicker, { label: 'From', defaultValue: '2026-12-18', clearable: true, locale: 'en' }),
    );
    expect(en).toContain('aria-label="Clear date"');
    const ja = renderToStaticMarkup(
      React.createElement(DatePicker, { label: '開始日', defaultValue: '2026-12-18', clearable: true, locale: 'ja' }),
    );
    expect(ja).toContain('aria-label="日付をクリア"');
  });

  it('plan clearable/locale validate and survive both codegens', () => {
    const result = validateCompositionRequest(
      { root: { component: 'date-picker', props: { label: '시작일', defaultValue: '2026-12-18', clearable: true, locale: 'en' } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToReactCode(result.plan!, manifest)).toContain('clearable={true}');
    expect(planToHtmlCode(result.plan!, manifest)).toContain('data-clearable="true"');
  });

  it('plan rejects non-boolean clearable and unknown locale', () => {
    for (const props of [{ clearable: 'yes' }, { locale: 'fr' }]) {
      const result = validateCompositionRequest(
        { root: { component: 'date-picker', props } }, manifest,
      );
      expect(result.report.errors.length).toBeGreaterThan(0);
    }
  });
});
