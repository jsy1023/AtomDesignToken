import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Stepper } from '../components/ui/Stepper';

// Stepper gaps found by using it as a screen-reader user would:
// 1. Done/current/upcoming were visual only (a check glyph and colors);
//    nothing announced which steps were finished or still ahead.
// 2. The list had no accessible name, and the number/check dot was read
//    as content.
// 3. Duplicate labels collided as React keys, an empty steps array still
//    rendered an empty list, and a negative `current` silently showed
//    no current step at all.
const STEPS = ['접수', '진행', '완료'];

describe('Stepper accessibility', () => {
  it('announces done, current and upcoming state in text', () => {
    const html = renderToStaticMarkup(React.createElement(Stepper, { steps: STEPS, current: 1 }));
    expect(html).toContain('(완료)');
    expect(html).toContain('(현재 단계)');
    expect(html).toContain('(예정)');
    expect(html).toContain('aria-current="step"');
  });

  it('names the list and hides the decorative dot', () => {
    const html = renderToStaticMarkup(React.createElement(Stepper, { steps: STEPS, current: 0 }));
    expect(html).toContain('aria-label="진행 단계"');
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(3);
    const custom = renderToStaticMarkup(
      React.createElement(Stepper, { steps: STEPS, current: 0, ariaLabel: '주문 진행' }),
    );
    expect(custom).toContain('aria-label="주문 진행"');
  });

  it('renders duplicate labels as separate steps', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, { steps: ['확인', '확인', '완료'], current: 1 }),
    );
    expect(html.match(/<li/g)).toHaveLength(3);
    expect(html.match(/확인/g)).toHaveLength(2);
  });

  it('renders nothing for empty steps', () => {
    expect(renderToStaticMarkup(React.createElement(Stepper, { steps: [], current: 0 }))).toBe('');
  });

  it('clamps out-of-range current instead of losing the current step', () => {
    const neg = renderToStaticMarkup(React.createElement(Stepper, { steps: STEPS, current: -1 }));
    expect(neg).toContain('aria-current="step"');
    expect(neg).not.toContain('(완료)');
    const allDone = renderToStaticMarkup(
      React.createElement(Stepper, { steps: STEPS, current: STEPS.length }),
    );
    expect(allDone.match(/\(완료\)/g)).toHaveLength(3);
    expect(allDone).not.toContain('aria-current');
  });

  it('ships the visually-hidden utility the status text relies on', () => {
    for (const path of ['css/base/surfaces.css', 'css/atom-ui.css']) {
      const css = readFileSync(path, 'utf8');
      expect(css).toContain('.atom-sr-only');
    }
  });
});
