import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Progress } from '../components/ui/Progress';
import { Slider } from '../components/ui/Slider';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (value display): Rating shows value/max beside its label,
// but Slider and Progress render no value text at all. A volume/price
// slider gives no readable number, a unit (%, 원, px) cannot reach the
// screen reader (no aria-valuetext), and a progress bar's percent is
// only a fill width. showValue (+ Slider formatValue for units) closes
// the pattern; defaults stay unchanged.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('slider/progress value display', () => {
  it('slider showValue renders the current value as an output', () => {
    const html = renderToStaticMarkup(
      React.createElement(Slider, { label: '음량', defaultValue: 40, showValue: true }),
    );
    expect(html).toContain('atom-slider-value');
    expect(html).toContain('>40<');
  });

  it('slider formatValue drives visible text and aria-valuetext', () => {
    const html = renderToStaticMarkup(
      React.createElement(Slider, {
        label: '밝기',
        defaultValue: 70,
        showValue: true,
        formatValue: (v: number) => `${v}%`,
      }),
    );
    expect(html).toContain('>70%<');
    expect(html).toContain('aria-valuetext="70%"');
  });

  it('slider without showValue renders no value text (default unchanged)', () => {
    const html = renderToStaticMarkup(
      React.createElement(Slider, { label: '음량', defaultValue: 40 }),
    );
    expect(html).not.toContain('atom-slider-value');
    expect(html).not.toContain('aria-valuetext');
  });

  it('progress showValue renders percent text and aria-valuetext', () => {
    const html = renderToStaticMarkup(
      React.createElement(Progress, { value: 3, max: 4, showValue: true, 'aria-label': '업로드' }),
    );
    expect(html).toContain('atom-progress-value');
    expect(html).toContain('>75%<');
    expect(html).toContain('aria-valuetext="75%"');
  });

  it('indeterminate progress shows no percent (unknown duration)', () => {
    const html = renderToStaticMarkup(
      React.createElement(Progress, { indeterminate: true, showValue: true }),
    );
    expect(html).not.toContain('atom-progress-value');
    expect(html).not.toContain('aria-valuetext');
  });

  it('plan showValue validates and survives both codegens', () => {
    const slider = validateCompositionRequest(
      { root: { component: 'slider', props: { label: '음량', defaultValue: 40, showValue: true } } },
      manifest,
    );
    expect(slider.report.ok, JSON.stringify(slider.report.errors)).toBe(true);
    expect(planToReactCode(slider.plan!, manifest)).toContain('showValue={true}');
    const sliderHtml = planToHtmlCode(slider.plan!, manifest);
    expect(sliderHtml).toContain('atom-slider-value');
    expect(sliderHtml).toContain('>40<');
    // The displayed value must follow the thumb in static markup, not
    // freeze at the starting value (PR #19 review).
    expect(sliderHtml).toContain('oninput="this.nextElementSibling.textContent=this.value"');

    const progress = validateCompositionRequest(
      { root: { component: 'progress', props: { value: 75, showValue: true } } },
      manifest,
    );
    expect(progress.report.ok, JSON.stringify(progress.report.errors)).toBe(true);
    expect(planToReactCode(progress.plan!, manifest)).toContain('showValue={true}');
    const progressHtml = planToHtmlCode(progress.plan!, manifest);
    expect(progressHtml).toContain('atom-progress-value');
    expect(progressHtml).toContain('>75%<');
    expect(progressHtml).toContain('aria-valuetext="75%"');
  });
});
