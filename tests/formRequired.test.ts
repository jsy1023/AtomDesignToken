import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Switch } from '../components/ui/Switch';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { Checkbox } from '../components/ui/Checkbox';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';

// Pattern audit (required fields): only DatePicker had required + a label
// * marker. Input/Textarea/Checkbox passed native required through but
// showed no marker, and Select/Combobox/TokenSelect/Switch/Radio/Rating/
// ToggleGroup had no required prop at all — a required choice could not be
// marked visually, announced to screen readers, or expressed in a plan.
// Slider is excluded: a range always has a value.
const options = [{ value: 'a', label: 'A' }];
const render = (el: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(el as never, props as never));

describe('required fields are marked and announced', () => {
  it.each([
    ['Input', Input, { label: '이메일', required: true }],
    ['Textarea', Textarea, { label: '소개', required: true }],
    ['Select', Select, { label: '지역', options, required: true }],
    ['Combobox', Combobox, { label: '도시', options, required: true }],
    ['TokenSelect', TokenSelect, { label: '토큰', options: [], required: true }],
    ['Switch', Switch, { label: '약관 동의', required: true }],
    ['Rating', Rating, { label: '평점', required: true }],
    ['Checkbox', Checkbox, { label: '동의', required: true }],
  ])('%s shows a * marker and aria-required', (_name, el, props) => {
    const html = render(el, props);
    expect(html).toContain('aria-hidden="true"> *</span>');
    expect(html).toContain('aria-required="true"');
  });

  it('native controls carry the required attribute for form validation', () => {
    for (const [el, props] of [
      [Input, { label: '이메일', required: true }],
      [Textarea, { label: '소개', required: true }],
      [Combobox, { label: '도시', options, required: true }],
      [Checkbox, { label: '동의', required: true }],
      [RadioGroup, { 'aria-label': '배송', options, required: true }],
    ] as const) {
      expect(render(el, props)).toContain('required=""');
    }
  });

  it('RadioGroup and ToggleGroup announce aria-required on the group', () => {
    expect(render(RadioGroup, { 'aria-label': '배송', options, required: true }))
      .toContain('aria-required="true"');
    expect(render(ToggleGroup, { label: '기간', options, required: true }))
      .toContain('aria-required="true"');
  });

  it('no marker or aria-required when required is omitted', () => {
    const html = render(Select, { label: '지역', options });
    expect(html).not.toContain('aria-required');
    expect(html).not.toContain('> *</span>');
  });

  it('manifest exposes required for every field control', () => {
    for (const id of ['input', 'textarea', 'select', 'combobox', 'date-picker',
      'checkbox', 'switch', 'radio', 'toggle-group', 'token-select', 'rating']) {
      expect(COMPONENT_CONTENT_PROPS[id]).toContain('required');
    }
  });
});
