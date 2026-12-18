import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { DatePicker } from '../components/ui/DatePicker';
import { Switch } from '../components/ui/Switch';
import { RadioGroup } from '../components/ui/Radio';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { Slider } from '../components/ui/Slider';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Rating } from '../components/ui/Rating';
import { COMPONENT_CONTENT_PROPS, type AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (autoFocus): Input/Textarea/Checkbox accept the native
// autoFocus prop, but the nine custom controls (Select, Combobox,
// TokenSelect, Switch, Slider, DatePicker, RadioGroup, Rating,
// ToggleGroup) have no autoFocus in their prop surface at all — a form
// whose first field is a custom control cannot put initial focus there
// (login/search screens, dialog first field) without reaching for a ref
// + effect, and a plan cannot express it either. autoFocus must land on
// the same element ref forwards to (trigger/input/tab-stop item), exactly
// once, and never on a disabled control.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
const render = (el: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(el as never, props as never));
const count = (html: string) => html.split('autofocus=""').length - 1;

const CUSTOM = [
  ['Select', Select, { label: '지역', options }],
  ['Combobox', Combobox, { label: '도시', options }],
  ['DatePicker', DatePicker, { label: '날짜' }],
  ['Switch', Switch, { label: '알림' }],
  ['RadioGroup', RadioGroup, { 'aria-label': '배송', options }],
  ['ToggleGroup', ToggleGroup, { label: '기간', options }],
  ['Slider', Slider, { label: '볼륨' }],
  ['TokenSelect', TokenSelect, { label: '토큰', options: [] }],
  ['Rating', Rating, { label: '평점' }],
] as const;

describe('autoFocus on custom form controls', () => {
  it.each(CUSTOM)('%s renders autofocus exactly once', (_name, el, props) => {
    expect(count(render(el, { ...props, autoFocus: true }))).toBe(1);
  });

  it.each(CUSTOM)('%s omits autofocus by default and when disabled', (_name, el, props) => {
    expect(count(render(el, { ...props }))).toBe(0);
    expect(count(render(el, { ...props, autoFocus: true, disabled: true }))).toBe(0);
  });

  it('group autoFocus lands on the tab-stop item, not the first item', () => {
    // RadioGroup checked option b: autofocus must be on b's input.
    const radio = render(RadioGroup, { 'aria-label': '배송', options, defaultValue: 'b', autoFocus: true });
    expect(radio).toMatch(/value="b"[^>]*autofocus=""|autofocus=""[^>]*value="b"/);
    // Rating defaultValue 3: autofocus on the checked (3rd) star.
    const rating = render(Rating, { label: '평점', defaultValue: 3, autoFocus: true });
    const stars = rating.match(/<button[^>]*role="radio"[^>]*>/g) ?? [];
    expect(stars.findIndex((s) => s.includes('autofocus'))).toBe(2);
  });

  it('manifest exposes autoFocus for every form control', () => {
    for (const id of ['input', 'textarea', 'select', 'combobox', 'date-picker',
      'checkbox', 'switch', 'radio', 'toggle-group', 'slider', 'token-select', 'rating']) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('autoFocus');
      const registered = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(registered, id).toContain('autoFocus');
    }
  });

  it('plan validation accepts boolean autoFocus and rejects strings', () => {
    const okPlan = {
      id: 'login', root: { component: 'container', children: [
        { component: 'select', props: { label: '지역', options: 'a:A, b:B', autoFocus: true } },
        { component: 'rating', props: { label: '평점', autoFocus: true } },
      ] },
    };
    const { report } = validateCompositionRequest(okPlan, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const bad = validateCompositionRequest(
      { id: 'x', root: { component: 'input', props: { label: '이메일', autoFocus: 'true' } } },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('autoFocus');
  });

  it('codegen carries autoFocus into React, HTML and Vue output', () => {
    const plan = {
      id: 'login', root: { component: 'container', children: [
        { component: 'input', props: { label: '이메일', name: 'email', autoFocus: true } },
        { component: 'select', props: { label: '지역', name: 'region', options: 'a:A, b:B', autoFocus: true } },
        { component: 'radio', props: { 'aria-label': '배송', name: 'ship', options: 'a:A, b:B', autoFocus: true } },
        { component: 'toggle-group', props: { label: '기간', name: 'period', options: 'a:A, b:B', autoFocus: true } },
        { component: 'rating', props: { label: '평점', name: 'score', autoFocus: true } },
      ] },
    };
    const { plan: validated, report } = validateCompositionRequest(plan, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(validated!, manifest);
    expect(react).toContain('autoFocus={true}');

    for (const code of [planToHtmlCode(validated!, manifest), planToVueCode(validated!, manifest)]) {
      // One autofocus per control that asked for it, groups included.
      expect(code.split('autofocus').length - 1).toBe(5);
    }
  });
});
