import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RadioGroup } from '../components/ui/Radio';

// Two RadioGroups without an explicit name used to share the fixed default
// name "atom-radio-group", forming one native radio group: arrow keys
// traversed both groups and form submission merged their values. The group
// also had no accessible name, no way to disable an option, and
// outline:none with no focus rule, so keyboard focus was invisible.
const options = [
  { value: 'card', label: '카드' },
  { value: 'transfer', label: '계좌이체' },
];

function namesIn(html: string): string[] {
  return [...html.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
}

describe('RadioGroup isolation and accessibility', () => {
  it('gives each unnamed group its own native radio name', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        'div',
        null,
        React.createElement(RadioGroup, { options, value: 'card' }),
        React.createElement(RadioGroup, { options, value: 'transfer' }),
      ),
    );
    const names = namesIn(html);
    expect(names).toHaveLength(4);
    expect(names[0]).toBe(names[1]);
    expect(names[2]).toBe(names[3]);
    expect(names[0]).not.toBe(names[2]);
    expect(names[0]).not.toBe('atom-radio-group');
  });

  it('keeps an explicit name and forwards the accessible name', () => {
    const html = renderToStaticMarkup(
      React.createElement(RadioGroup, {
        options,
        name: 'payment',
        value: 'card',
        'aria-label': '결제 수단',
      }),
    );
    expect(namesIn(html)).toEqual(['payment', 'payment']);
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="결제 수단"');
    const byId = renderToStaticMarkup(
      React.createElement(RadioGroup, { options, 'aria-labelledby': 'pay-heading' }),
    );
    expect(byId).toContain('aria-labelledby="pay-heading"');
  });

  it('disables a single option or the whole group', () => {
    const html = renderToStaticMarkup(
      React.createElement(RadioGroup, {
        options: [options[0], { ...options[1], disabled: true }],
        value: 'card',
      }),
    );
    expect(html.match(/disabled=""/g)).toHaveLength(1);
    expect(html).toContain('atom-radio-label-disabled');

    const all = renderToStaticMarkup(
      React.createElement(RadioGroup, { options, disabled: true }),
    );
    expect(all.match(/disabled=""/g)).toHaveLength(2);
  });

  it('shows a keyboard focus ring and disabled state in the shipped CSS', () => {
    for (const file of ['css/base/forms.css', 'css/atom-ui.css']) {
      const css = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      expect(css, file).toContain('.atom-radio:focus-visible');
      expect(css, file).toContain('.atom-radio:disabled');
      expect(css, file).toContain('.atom-radio-label-disabled');
    }
  });
});
