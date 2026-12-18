import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from '../components/ui/Input';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (input trailing actions): the gallery guide tells users
// to place a one-click clear (X) button in text fields, but Input has no
// clearable/passwordToggle API — every project hand-rolls the trailing
// button, its aria-label and the value wiring, and a plan cannot express
// either action so generated login/search screens lose them. Input also
// has no locale, so the hand-rolled labels cannot follow KO/EN/JA.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('input trailing actions', () => {
  it('clearable renders a labelled clear button when a value is present', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { label: '검색', defaultValue: '토큰', clearable: true }),
    );
    expect(html).toContain('atom-field-action');
    expect(html).toContain('aria-label="입력 지우기"');
    expect(html).toContain('type="button"');
  });

  it('clearable hides the button while empty, disabled or readOnly', () => {
    for (const props of [
      { label: '검색', clearable: true },
      { label: '검색', defaultValue: '토큰', clearable: true, disabled: true },
      { label: '검색', defaultValue: '토큰', clearable: true, readOnly: true },
    ]) {
      expect(renderToStaticMarkup(React.createElement(Input, props)))
        .not.toContain('atom-field-action');
    }
  });

  it('passwordToggle renders a show button with aria-pressed=false', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, {
        label: '비밀번호', type: 'password', passwordToggle: true, locale: 'en',
      }),
    );
    expect(html).toContain('type="password"');
    expect(html).toContain('aria-label="Show password"');
    expect(html).toContain('aria-pressed="false"');
  });

  it('without the new props the field renders unchanged', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { label: '이메일', type: 'email', defaultValue: 'a@b.c' }),
    );
    expect(html).not.toContain('atom-field-action');
  });

  it('plan clearable/passwordToggle validate and survive both codegens', () => {
    const search = validateCompositionRequest(
      { root: { component: 'input', props: { label: '검색', clearable: true, locale: 'ja' } } },
      manifest,
    );
    expect(search.report.ok, JSON.stringify(search.report.errors)).toBe(true);
    expect(planToReactCode(search.plan!, manifest)).toContain('clearable={true}');
    const searchHtml = planToHtmlCode(search.plan!, manifest);
    expect(searchHtml).toContain('data-clearable="true"');
    // HTML output must carry a working clear button, not only the marker
    // (PR #19 review): labelled in the plan locale, inline handler that
    // empties the sibling input and refocuses it.
    expect(searchHtml).toContain('class="atom-field-action"');
    expect(searchHtml).toContain('aria-label="入力をクリア"');
    expect(searchHtml).toContain("i.value=''");
    expect(searchHtml).toContain("dispatchEvent(new Event('input'");

    const login = validateCompositionRequest(
      {
        root: {
          component: 'input',
          props: { label: '비밀번호', inputType: 'password', passwordToggle: true },
        },
      },
      manifest,
    );
    expect(login.report.ok, JSON.stringify(login.report.errors)).toBe(true);
    expect(planToReactCode(login.plan!, manifest)).toContain('passwordToggle={true}');
    const loginHtml = planToHtmlCode(login.plan!, manifest);
    expect(loginHtml).toContain('data-password-toggle="true"');
    // Working show/hide toggle in static markup (PR #19 review): flips
    // the input type and keeps aria-pressed/aria-label in sync.
    expect(loginHtml).toContain('aria-label="비밀번호 보기"');
    expect(loginHtml).toContain('aria-pressed="false"');
    expect(loginHtml).toContain("i.type=show?'text':'password'");
    expect(loginHtml).toContain('비밀번호 숨기기');
  });

  it('plan rejects passwordToggle without a password input and string booleans', () => {
    const wrongType = validateCompositionRequest(
      { root: { component: 'input', props: { label: '검색', passwordToggle: true } } },
      manifest,
    );
    expect(wrongType.report.errors.length).toBeGreaterThan(0);

    const dateClearable = validateCompositionRequest(
      { root: { component: 'input', props: { label: '날짜', inputType: 'date', clearable: true } } },
      manifest,
    );
    expect(dateClearable.report.errors.length).toBeGreaterThan(0);

    const stringBool = validateCompositionRequest(
      { root: { component: 'input', props: { label: '검색', clearable: 'true' } } },
      manifest,
    );
    expect(stringBool.report.errors.length).toBeGreaterThan(0);
  });
});
