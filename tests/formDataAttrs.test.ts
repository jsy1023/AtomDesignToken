import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Combobox } from '../components/ui/Combobox';
import { DatePicker } from '../components/ui/DatePicker';
import { pickDataAttrs } from '../components/ui/dataAttrs';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { Select } from '../components/ui/Select';
import { Slider } from '../components/ui/Slider';
import { Switch } from '../components/ui/Switch';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { TokenSelect } from '../components/ui/TokenSelect';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';

// Pattern audit (data-* passthrough): Input/Textarea/Checkbox spread native
// attributes, so data-testid / data-analytics hooks work. The nine custom
// form controls destructured only named props, so the same hooks were
// silently dropped — a form could not be located in tests or analytics
// once a field became a Select/Switch/Rating/... Each control must carry
// data-* exactly once, on its interactive element (groups: the radiogroup).
const HOOKS = { 'data-testid': 'field-x', 'data-analytics': 'checkout' } as const;

const CASES: Array<[string, React.ReactElement]> = [
  ['Select', React.createElement(Select, { options: [{ value: 'a', label: 'A' }], ...HOOKS })],
  ['Combobox', React.createElement(Combobox, { options: [{ value: 'a', label: 'A' }], ...HOOKS })],
  ['TokenSelect', React.createElement(TokenSelect, { options: [], ...HOOKS })],
  ['Switch', React.createElement(Switch, { label: '알림', ...HOOKS })],
  ['Slider', React.createElement(Slider, { ...HOOKS })],
  ['DatePicker', React.createElement(DatePicker, { ...HOOKS })],
  ['RadioGroup', React.createElement(RadioGroup, { options: [{ value: 'a', label: 'A' }], ...HOOKS })],
  ['Rating', React.createElement(Rating, { ...HOOKS })],
  ['ToggleGroup', React.createElement(ToggleGroup, { options: [{ value: 'a', label: 'A' }], ...HOOKS })],
];

describe('custom form controls pass data-* hooks through', () => {
  it.each(CASES)('%s renders data-testid/data-analytics exactly once', (_name, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/data-testid="field-x"/g)).toHaveLength(1);
    expect(html.match(/data-analytics="checkout"/g)).toHaveLength(1);
  });

  it('pickDataAttrs keeps only data-* entries', () => {
    expect(pickDataAttrs({ 'data-testid': 'a', title: 'x', onClick: () => {} })).toEqual({
      'data-testid': 'a',
    });
    expect(pickDataAttrs({})).toEqual({});
  });

  it('dataAttrs ships as a support module on CLI add', () => {
    expect(SUPPORT_MODULES).toContain('dataAttrs.ts');
  });
});
