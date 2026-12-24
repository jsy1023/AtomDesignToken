// Pattern audit (plan unfillable required): a required control the user
// cannot reach or edit — hidden/inert (itself or an ancestor) or
// readOnly — with an empty initial value validated clean. The generated
// reservation form then blocks submission on a field the user cannot
// fill: a hidden required input is not focusable, so the browser cannot
// even show the validation message. A satisfied initial value (prefilled
// hidden field) and a reachable required field stay legal. The same
// silent bypass applies to disabled required controls (barred from
// constraint validation; native values are not even submitted) and to
// required choice/date controls whose every option/date is disabled.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (root: unknown) =>
  validateCompositionRequest({ title: '예약', root }, manifest);

const wrap = (children: unknown[]) => ({ component: 'container', children });

describe('plan validation rejects unfillable required controls', () => {
  it('a hidden required input with no value fails', () => {
    const { plan, report } = validate(wrap([
      { component: 'input', props: { label: '이름', name: 'name', required: true, hidden: true } },
      { component: 'button', props: { children: '예약', buttonType: 'submit' } },
    ]));
    expect(plan).toBeNull();
    const err = report.errors.find((e) => e.code === 'unfillable-required');
    expect(err).toBeDefined();
    expect(err!.path).toBe('root.children[0].props.required');
    expect(err!.message).toContain('hidden');
  });

  it('a required input under a hidden ancestor fails', () => {
    const { report } = validate(wrap([
      {
        component: 'card',
        props: { hidden: true },
        children: [
          { component: 'input', props: { label: '이름', name: 'name', required: true } },
        ],
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a required select under an inert ancestor with no value fails', () => {
    const { report } = validate(wrap([
      {
        component: 'card',
        props: { inert: true },
        children: [
          {
            component: 'select',
            props: { label: '객실', name: 'room', required: true, options: 'a:A,b:B' },
          },
        ],
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a readOnly required input with no value fails', () => {
    const { report } = validate(wrap([
      { component: 'input', props: { label: '이름', name: 'name', required: true, readOnly: true } },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('an unchecked hidden required checkbox fails', () => {
    const { report } = validate(wrap([
      {
        component: 'checkbox',
        props: { children: '약관 동의', name: 'agree', required: true, hidden: true },
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a prefilled hidden required input stays legal', () => {
    const { plan, report } = validate(wrap([
      {
        component: 'input',
        props: { label: '이름', name: 'name', required: true, hidden: true, defaultValue: '홍길동' },
      },
    ]));
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
  });

  it('a checked hidden required checkbox stays legal', () => {
    const { report } = validate(wrap([
      {
        component: 'checkbox',
        props: {
          children: '약관 동의', name: 'agree', required: true, hidden: true, defaultChecked: true,
        },
      },
    ]));
    expect(report.errors).toEqual([]);
  });

  it('a reachable required input stays legal', () => {
    const { report } = validate(wrap([
      { component: 'input', props: { label: '이름', name: 'name', required: true } },
    ]));
    expect(report.errors).toEqual([]);
  });

  it('a hidden optional input stays legal', () => {
    const { report } = validate(wrap([
      { component: 'input', props: { label: '이름', name: 'name', hidden: true } },
    ]));
    expect(report.errors).toEqual([]);
  });

  it('a disabled required input fails even with a prefilled value', () => {
    const { report } = validate(wrap([
      {
        component: 'input',
        props: { label: '이름', name: 'name', required: true, disabled: true, defaultValue: '홍길동' },
      },
    ]));
    const err = report.errors.find((e) => e.code === 'unfillable-required');
    expect(err).toBeDefined();
    expect(err!.message).toContain('disabled');
  });

  it('a disabled required checkbox fails', () => {
    const { report } = validate(wrap([
      {
        component: 'checkbox',
        props: { children: '약관 동의', name: 'agree', required: true, disabled: true },
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a required select whose options are all disabled fails', () => {
    const { report } = validate(wrap([
      {
        component: 'select',
        props: {
          label: '인원', name: 'people', required: true,
          options: 'disabled:1:1명, disabled:2:2명',
        },
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a required radio group whose options are all disabled fails', () => {
    const { report } = validate(wrap([
      {
        component: 'radio',
        props: {
          name: 'time', required: true,
          options: 'disabled:10:10시, disabled:11:11시',
        },
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a required calendar whose whole range is disabled fails', () => {
    const { report } = validate(wrap([
      {
        component: 'calendar',
        props: {
          name: 'date', required: true,
          min: '2026-12-25', max: '2026-12-26',
          disabledDates: '2026-12-25,2026-12-26',
        },
      },
    ]));
    expect(report.errors.some((e) => e.code === 'unfillable-required')).toBe(true);
  });

  it('a required choice control given no options at all fails', () => {
    // All-disabled options were rejected, but omitting `options`
    // entirely slipped through: codegen emits options={[]}, so the
    // required reservation field offers nothing to pick and the form
    // can never submit. A defaultValue naming no option is not a
    // satisfying initial value either — the generated control shows
    // blank and submits empty.
    for (const node of [
      { component: 'select', props: { label: '시간', name: 'time', required: true } },
      { component: 'combobox', props: { label: '시간', name: 'time', required: true } },
      { component: 'radio', props: { name: 'time', required: true } },
      { component: 'toggle-group', props: { label: '시간', name: 'time', required: true } },
      {
        component: 'select',
        props: { label: '시간', name: 'time', required: true, defaultValue: '10' },
      },
    ]) {
      const { report } = validate(wrap([node]));
      const err = report.errors.find((e) => e.code === 'unfillable-required');
      expect(err, JSON.stringify(node)).toBeDefined();
      expect(err!.message).toContain('no options');
    }
  });

  it('an optional choice control without options and a required token-select stay legal', () => {
    // Optional empty choice is a shell the designer may fill later;
    // token-select is free text with a datalist, so typing fills it.
    const { report } = validate(wrap([
      { component: 'select', props: { label: '시간', name: 'time' } },
      { component: 'token-select', props: { label: '토큰', name: 'token', required: true } },
    ]));
    expect(report.errors).toEqual([]);
  });

  it('a disabled optional input and a partly disabled required select stay legal', () => {
    const { report } = validate(wrap([
      { component: 'input', props: { label: '이름', name: 'name', disabled: true } },
      {
        component: 'select',
        props: {
          label: '인원', name: 'people', required: true,
          options: 'disabled:1:1명, 2:2명',
        },
      },
      {
        component: 'calendar',
        props: {
          name: 'date', required: true,
          min: '2026-12-25', max: '2026-12-27',
          disabledDates: '2026-12-25,2026-12-26',
        },
      },
    ]));
    expect(report.errors).toEqual([]);
  });
});
