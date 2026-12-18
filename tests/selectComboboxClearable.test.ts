import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (selection clear): Input has clearable, but Select and
// Combobox offer no way back to the empty/placeholder state once a value
// is picked — filter bars ("전체"로 되돌리기) must hand-roll an external
// reset button or add a fake empty option, and a plan cannot express
// clearing at all, so generated filter screens lose it.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const options = [
  { value: 'seoul', label: '서울' },
  { value: 'busan', label: '부산' },
];

describe('select/combobox clearable', () => {
  it('Select clearable renders a labelled clear button when a value is present', () => {
    const html = renderToStaticMarkup(
      React.createElement(Select, { label: '지역', options, defaultValue: 'seoul', clearable: true }),
    );
    expect(html).toContain('aria-label="선택 지우기"');
    expect(html).toContain('atom-field-action');
  });

  it('Select clearable hides the button while empty, disabled or readOnly', () => {
    for (const props of [
      { label: '지역', options, clearable: true },
      { label: '지역', options, defaultValue: 'seoul', clearable: true, disabled: true },
      { label: '지역', options, defaultValue: 'seoul', clearable: true, readOnly: true },
      { label: '지역', options, defaultValue: 'seoul' },
    ]) {
      const html = renderToStaticMarkup(React.createElement(Select, props));
      expect(html).not.toContain('선택 지우기');
    }
  });

  it('Combobox clearable renders a labelled clear button following locale', () => {
    const html = renderToStaticMarkup(
      React.createElement(Combobox, {
        label: 'City', options, defaultValue: 'busan', clearable: true, locale: 'en',
      }),
    );
    expect(html).toContain('aria-label="Clear selection"');
    const empty = renderToStaticMarkup(
      React.createElement(Combobox, { label: '지역', options, clearable: true }),
    );
    expect(empty).not.toContain('선택 지우기');
  });

  it('plan clearable validates and survives both codegens for select and combobox', () => {
    for (const component of ['select', 'combobox']) {
      const result = validateCompositionRequest(
        {
          root: {
            component,
            props: { label: '지역', options: 'seoul:서울, busan:부산', clearable: true },
          },
        },
        manifest,
      );
      expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
      expect(planToReactCode(result.plan!, manifest)).toContain('clearable={true}');
      expect(planToHtmlCode(result.plan!, manifest)).toContain('data-clearable="true"');
    }
  });

  it('plan rejects a string clearable', () => {
    const result = validateCompositionRequest(
      {
        root: {
          component: 'select',
          props: { label: '지역', options: 'seoul:서울', clearable: 'true' },
        },
      },
      manifest,
    );
    expect(result.report.errors.length).toBeGreaterThan(0);
  });
});
