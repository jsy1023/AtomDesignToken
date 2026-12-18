import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Calendar } from '../components/ui/Calendar';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (form participation): every other selection control
// (DatePicker, Rating, Select, ...) submits via name+hidden input, shows
// required/error/helperText, and offers clearable — Calendar does none of
// it, so a booking form loses the picked day on submit, cannot mark the
// day required or show a validation message, and cannot return to the
// empty state. A plan cannot express any of it either.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const picked = new Date(2026, 11, 25);

describe('calendar form participation', () => {
  it('submits the picked day as a hidden ISO input when named', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, { name: 'checkin', form: 'booking', defaultSelected: picked } as never),
    );
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="checkin"');
    expect(html).toContain('form="booking"');
    expect(html).toContain('value="2026-12-25"');
  });

  it('shows a labelled clear button only while a day is picked', () => {
    const withDay = renderToStaticMarkup(
      React.createElement(Calendar, { defaultSelected: picked, clearable: true } as never),
    );
    expect(withDay).toContain('aria-label="날짜 지우기"');
    const empty = renderToStaticMarkup(
      React.createElement(Calendar, { clearable: true } as never),
    );
    expect(empty).not.toContain('날짜 지우기');
    const notClearable = renderToStaticMarkup(
      React.createElement(Calendar, { defaultSelected: picked } as never),
    );
    expect(notClearable).not.toContain('날짜 지우기');
  });

  it('marks required and wires error/helperText like other fields', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, { required: true, error: '날짜를 선택하세요' } as never),
    );
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('날짜를 선택하세요');
    expect(html).toMatch(/aria-describedby="[^"]+-message"/);
    const help = renderToStaticMarkup(
      React.createElement(Calendar, { helperText: '체크인 날짜' } as never),
    );
    expect(help).toContain('체크인 날짜');
    expect(help).not.toContain('aria-invalid');
  });

  it('plan accepts name/required/clearable/error and codegen carries them', () => {
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'calendar', props: { selected: '2026-12-25', name: 'checkin', required: true, clearable: true, error: '날짜를 선택하세요' } } } as never,
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('name="checkin"');
    expect(react).toContain('clearable');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('data-clearable="true"');
    expect(html).toContain('name="checkin"');
  });

  it('plan rejects a non-boolean clearable', () => {
    const { report } = validateCompositionRequest(
      { root: { component: 'calendar', props: { clearable: 'yes' } } } as never,
      manifest,
    );
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.path.endsWith('props.clearable'))).toBe(true);
  });
});
