import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Progress } from '../components/ui/Progress';
import { Slider } from '../components/ui/Slider';

// Progress docs (lib/data/components.ts propsSpec) promise variant="warning"
// and an indeterminate mode, but the component only typed primary|success
// and ignored indeterminate — the warning bar had no CSS at all (invisible)
// and an unknown-progress bar sat at 0%. Out-of-range values also disagreed
// with themselves: value=150 clamped the bar to 100% while aria-valuenow
// still said 150 (> aria-valuemax), and NaN rendered width:NaN%.
// Slider had no label/id/name/disabled, so it could not be labelled with a
// visible <label>, submitted in a form, or disabled like every other
// form control in the system.

describe('Progress numeric contract', () => {
  it('clamps aria-valuenow to the same range as the bar', () => {
    const over = renderToStaticMarkup(
      React.createElement(Progress, { value: 150, 'aria-label': '업로드' }),
    );
    expect(over).toContain('aria-valuenow="100"');
    expect(over).toContain('width:100%');

    const under = renderToStaticMarkup(
      React.createElement(Progress, { value: -20, 'aria-label': '업로드' }),
    );
    expect(under).toContain('aria-valuenow="0"');
    expect(under).toContain('width:0%');
  });

  it('treats NaN value and non-positive max as a sane empty bar', () => {
    const nan = renderToStaticMarkup(
      React.createElement(Progress, { value: NaN, 'aria-label': '업로드' }),
    );
    expect(nan).not.toContain('NaN');
    expect(nan).toContain('aria-valuenow="0"');

    const zeroMax = renderToStaticMarkup(
      React.createElement(Progress, { value: 5, max: 0, 'aria-label': '업로드' }),
    );
    expect(zeroMax).toContain('aria-valuemax="100"');
    expect(zeroMax).toContain('aria-valuenow="5"');
    expect(zeroMax).toContain('width:5%');
  });

  it('renders the documented warning variant with a real CSS rule', () => {
    const html = renderToStaticMarkup(
      React.createElement(Progress, { value: 80, variant: 'warning', 'aria-label': '용량' }),
    );
    expect(html).toContain('atom-progress-warning');
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf-8');
    expect(css).toMatch(/\.atom-progress-warning\s*\{[^}]*var\(--atom-color-warning\)/);
    // Success fill must come from the token, not a hardcoded hex.
    expect(css).toMatch(/\.atom-progress-success\s*\{[^}]*var\(--atom-color-success\)/);
  });

  it('indeterminate mode omits aria-valuenow and animates', () => {
    const html = renderToStaticMarkup(
      React.createElement(Progress, { indeterminate: true, 'aria-label': '불러오는 중' }),
    );
    expect(html).toContain('role="progressbar"');
    expect(html).not.toContain('aria-valuenow');
    expect(html).toContain('atom-progress-indeterminate');
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf-8');
    expect(css).toContain('@keyframes atom-progress-indeterminate');
    expect(css).toContain('prefers-reduced-motion');
  });
});

describe('Slider form contract', () => {
  it('associates a visible label and forwards id/name/disabled', () => {
    const html = renderToStaticMarkup(
      React.createElement(Slider, {
        value: 50,
        label: '음량',
        id: 'volume',
        name: 'volume',
        disabled: true,
      }),
    );
    expect(html).toContain('<label');
    expect(html).toContain('for="volume"');
    expect(html).toContain('음량');
    expect(html).toContain('id="volume"');
    expect(html).toContain('name="volume"');
    expect(html).toContain('disabled=""');
  });

  it('generates an id for the label when none is given', () => {
    const html = renderToStaticMarkup(
      React.createElement(Slider, { value: 10, label: '밝기' }),
    );
    const labelFor = html.match(/for="([^"]+)"/)?.[1];
    expect(labelFor).toBeTruthy();
    expect(html).toContain(`id="${labelFor}"`);
  });

  it('clamps out-of-range and NaN values into min..max', () => {
    const over = renderToStaticMarkup(React.createElement(Slider, { value: 999 }));
    expect(over).toContain('value="100"');
    const nan = renderToStaticMarkup(React.createElement(Slider, { value: NaN, min: 10 }));
    expect(nan).not.toContain('NaN');
    expect(nan).toContain('value="10"');
  });

  it('has disabled and focus-visible CSS', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/forms.css'), 'utf-8');
    expect(css).toMatch(/\.atom-slider-input:disabled/);
    expect(css).toMatch(/\.atom-slider-input:focus-visible/);
  });
});
