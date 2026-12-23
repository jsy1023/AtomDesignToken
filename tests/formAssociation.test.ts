import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { Combobox } from '../components/ui/Combobox';
import { DatePicker } from '../components/ui/DatePicker';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { Select } from '../components/ui/Select';
import { Slider } from '../components/ui/Slider';
import { Switch } from '../components/ui/Switch';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { TokenSelect } from '../components/ui/TokenSelect';
import { subscribeFormReset } from '../components/ui/formReset';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (form association): Button/Input/Textarea/Checkbox spread
// native attributes, so form="order-form" submits them from outside the
// <form> element (modal footer, sticky action bar). The custom controls
// destructure named props only, so form was silently dropped: their
// hidden/native input never joined the form, the value never submitted,
// and the form's reset event never reached them either. Plans rejected
// form as an unknown prop, so a generated screen could not express a
// submit bar outside the form at all.
const FORM_ID = 'order-form';
const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];

// [name, element, expected form="..." occurrences on submitting inputs]
const CASES: Array<[string, React.ReactElement, number]> = [
  ['Select', React.createElement(Select, { options: OPTIONS, name: 'sel', form: FORM_ID } as never), 1],
  ['Combobox', React.createElement(Combobox, { options: OPTIONS, name: 'combo', form: FORM_ID } as never), 1],
  ['TokenSelect', React.createElement(TokenSelect, { options: [{ id: '--x', name: 'X', value: '1px' }], name: 'tok', form: FORM_ID } as never), 1],
  ['Switch', React.createElement(Switch, { name: 'sw', form: FORM_ID } as never), 1],
  ['Rating', React.createElement(Rating, { name: 'rate', form: FORM_ID } as never), 1],
  ['ToggleGroup', React.createElement(ToggleGroup, { options: OPTIONS, name: 'tog', form: FORM_ID } as never), 1],
  ['RadioGroup', React.createElement(RadioGroup, { options: OPTIONS, name: 'rad', form: FORM_ID } as never), 2],
  ['Slider', React.createElement(Slider, { name: 'sli', form: FORM_ID } as never), 1],
  ['DatePicker', React.createElement(DatePicker, { name: 'date', form: FORM_ID } as never), 1],
];

describe('form association reaches the submitting input', () => {
  for (const [name, element, count] of CASES) {
    it(`${name} renders form="${FORM_ID}" on its submitting input(s)`, () => {
      const html = renderToStaticMarkup(element);
      expect(html.match(new RegExp(` form="${FORM_ID}"`, 'g'))).toHaveLength(count);
    });
  }

  it('subscribeFormReset listens on the associated form by id', () => {
    const listeners = new Map<string, () => void>();
    const form = {
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    // Control lives outside the form: closest('form') finds nothing.
    const element = {
      closest: () => null,
      ownerDocument: { getElementById: (id: string) => (id === FORM_ID ? form : null) },
    };
    const reset = vi.fn();
    const unsubscribe = subscribeFormReset(element as never, reset, FORM_ID);
    listeners.get('reset')?.();
    expect(reset).toHaveBeenCalledTimes(1);
    unsubscribe();
    expect(listeners.has('reset')).toBe(false);
  });

  it('a plan can set form on form controls and both codegens keep it', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    for (const component of ['select', 'switch', 'rating', 'toggle-group', 'radio', 'button', 'input']) {
      const props: Record<string, unknown> = { form: FORM_ID, name: 'field' };
      if (component === 'select' || component === 'radio' || component === 'toggle-group') {
        props.options = 'a:A, b:B';
      }
      if (component === 'button') props.buttonType = 'submit';
      // A submit button's form prop must name an as="form" element in
      // the plan (orphan-submit-button); controls may associate with a
      // form the host screen owns.
      const root = component === 'button'
        ? {
            component: 'container',
            children: [
              { component: 'container', props: { as: 'form', id: FORM_ID } },
              { component, props },
            ],
          }
        : { component, props };
      const { plan, report } = validateCompositionRequest({ root }, manifest);
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(true);
      expect(planToReactCode(plan!, manifest), component).toContain(`form="${FORM_ID}"`);
      expect(planToHtmlCode(plan!, manifest), component).toContain(`form="${FORM_ID}"`);
    }
  });

  it('a plan rejects a non-string form', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const bad = validateCompositionRequest(
      { root: { component: 'select', props: { form: 42, options: 'a:A' } } },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });
});
