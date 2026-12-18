import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { DatePicker } from '../components/ui/DatePicker';
import { Checkbox } from '../components/ui/Checkbox';
import { Switch } from '../components/ui/Switch';
import { RadioGroup } from '../components/ui/Radio';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { Slider } from '../components/ui/Slider';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Rating } from '../components/ui/Rating';
import { COMPONENT_CONTENT_PROPS, type AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (readOnly): only Rating had readOnly, and even it was not
// in the manifest, so a plan could not express it. Input/Textarea passed
// native readOnly through but plan/manifest never exposed it. The custom
// controls (Select/Combobox/Switch/Slider/RadioGroup/ToggleGroup/
// TokenSelect/DatePicker/Checkbox) had no readOnly at all, so a detail /
// confirmation screen had to use disabled — which drops the value from
// form submission, removes the control from the tab order, and greys it
// out. readOnly must mean: focusable, value submitted, change blocked,
// aria-readonly on custom controls, visually distinct from disabled.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
const render = (el: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(el as never, props as never));

const READONLY_IDS = ['input', 'textarea', 'select', 'combobox', 'date-picker',
  'checkbox', 'switch', 'radio', 'toggle-group', 'slider', 'token-select', 'rating'];

describe('readOnly form controls stay focusable and submittable', () => {
  it.each([
    ['Select', Select, { label: '지역', options, name: 'region', defaultValue: 'a', readOnly: true }],
    ['Combobox', Combobox, { label: '도시', options, name: 'city', defaultValue: 'a', readOnly: true }],
    ['Checkbox', Checkbox, { label: '동의', name: 'agree', defaultChecked: true, readOnly: true }],
    ['Switch', Switch, { label: '알림', name: 'notify', defaultChecked: true, readOnly: true }],
    ['RadioGroup', RadioGroup, { 'aria-label': '배송', options, name: 'ship', defaultValue: 'a', readOnly: true }],
    ['ToggleGroup', ToggleGroup, { label: '기간', options, name: 'period', defaultValue: 'a', readOnly: true }],
    ['Slider', Slider, { label: '볼륨', name: 'volume', defaultValue: 30, readOnly: true }],
    ['TokenSelect', TokenSelect, { label: '토큰', options: [], name: 'token', readOnly: true }],
    ['Rating', Rating, { label: '평점', name: 'score', defaultValue: 3, readOnly: true }],
  ])('%s announces aria-readonly without disabling the control', (_name, el, props) => {
    const html = render(el, props);
    expect(html).toContain('aria-readonly="true"');
    // disabled would drop the value from submission and the tab order.
    expect(html).not.toContain('disabled=""');
  });

  it.each([
    ['Input', Input, { label: '이메일', name: 'email', defaultValue: 'a@b.c', readOnly: true }],
    ['Textarea', Textarea, { label: '소개', name: 'bio', defaultValue: 'hi', readOnly: true }],
    ['DatePicker', DatePicker, { label: '날짜', name: 'date', defaultValue: '2026-12-25', readOnly: true }],
    ['Combobox', Combobox, { label: '도시', options, name: 'city', defaultValue: 'a', readOnly: true }],
  ])('%s carries the native readonly attribute', (_name, el, props) => {
    const html = render(el, props);
    expect(html).toMatch(/readonly=""/i);
    expect(html).not.toContain('disabled=""');
  });

  it('hidden inputs still submit the value (never disabled)', () => {
    for (const [el, props, name] of [
      [Select, { label: '지역', options, name: 'region', defaultValue: 'a', readOnly: true }, 'region'],
      [Switch, { label: '알림', name: 'notify', defaultChecked: true, readOnly: true }, 'notify'],
      [ToggleGroup, { label: '기간', options, name: 'period', defaultValue: 'a', readOnly: true }, 'period'],
      [Rating, { label: '평점', name: 'score', defaultValue: 3, readOnly: true }, 'score'],
    ] as const) {
      const html = render(el, props);
      expect(html).toContain(`type="hidden" name="${name}"`);
      expect(html).not.toMatch(new RegExp(`type="hidden"[^>]*disabled`));
    }
  });

  it('Rating readOnly keeps a tab stop (not display-only disabled stars)', () => {
    const html = render(Rating, { label: '평점', defaultValue: 3, readOnly: true });
    expect(html).toContain('tabindex="0"');
  });

  it('no aria-readonly when readOnly is omitted', () => {
    expect(render(Select, { label: '지역', options })).not.toContain('aria-readonly');
    expect(render(Switch, { label: '알림' })).not.toContain('aria-readonly');
  });

  it('manifest exposes readOnly for every form control', () => {
    for (const id of READONLY_IDS) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('readOnly');
      const registered = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(registered, id).toContain('readOnly');
    }
  });

  it('manifest exposes disabled for every form control', () => {
    // Slider had a disabled prop but no manifest entry, so a plan could
    // not express a disabled slider while every sibling control could.
    for (const id of READONLY_IDS) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('disabled');
      const registered = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(registered, id).toContain('disabled');
    }
  });

  it('plan validation accepts boolean readOnly and rejects strings', () => {
    const okPlan = {
      id: 'confirm', root: { component: 'container', children: [
        { component: 'select', props: { label: '지역', options: 'a:A, b:B', readOnly: true } },
        { component: 'slider', props: { label: '볼륨', readOnly: true } },
        { component: 'rating', props: { label: '평점', readOnly: true } },
      ] },
    };
    const { report } = validateCompositionRequest(okPlan, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const badPlan = {
      id: 'confirm', root: { component: 'input', props: { label: '이메일', readOnly: 'true' } },
    };
    const bad = validateCompositionRequest(badPlan, manifest);
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('readOnly');
  });

  it('codegen carries readOnly into React, HTML and Vue output', () => {
    const plan = {
      id: 'confirm', root: { component: 'container', children: [
        { component: 'input', props: { label: '이메일', name: 'email', readOnly: true } },
        { component: 'select', props: { label: '지역', name: 'region', options: 'a:A, b:B', readOnly: true } },
        { component: 'checkbox', props: { label: '동의', name: 'agree', readOnly: true } },
        { component: 'radio', props: { 'aria-label': '배송', name: 'ship', options: 'a:A, b:B', readOnly: true } },
        { component: 'toggle-group', props: { label: '기간', name: 'period', options: 'a:A, b:B', readOnly: true } },
        { component: 'rating', props: { label: '평점', name: 'score', readOnly: true } },
        { component: 'slider', props: { label: '볼륨', name: 'volume', readOnly: true } },
      ] },
    };
    const { plan: validated, report } = validateCompositionRequest(plan, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(validated!, manifest);
    expect(react).toContain('readOnly={true}');

    for (const code of [planToHtmlCode(validated!, manifest), planToVueCode(validated!, manifest)]) {
      // Native readonly where the element supports it (input)…
      expect(code).toMatch(/<input[^>]*readonly/);
      // …aria-readonly where it does not (select/checkbox/slider/groups).
      expect(code).toMatch(/<select[^>]*aria-readonly="true"/);
      expect(code).toContain('aria-readonly="true"');
      expect(code).not.toContain('disabled');
    }
  });
});
