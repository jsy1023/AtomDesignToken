import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';

// Triggers had aria-expanded but no id/aria-controls and panels had no
// role/aria-labelledby, so a screen reader could not tell which panel a
// trigger opens; the ▾ icon was announced as text, no item could start
// open or be disabled, and there was no focus-visible rule.
const items = [
  { id: 'fee', title: '수수료', content: '무료' },
  { id: 'limit', title: '한도', content: '1억' },
];

function ids(html: string): string[] {
  return [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
}

describe('Accordion accessibility', () => {
  it('links each trigger to its panel and names the region by the trigger', () => {
    const html = renderToStaticMarkup(React.createElement(Accordion, { items }));
    const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
    const labelledby = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
    expect(controls).toHaveLength(2);
    for (const panelId of controls) expect(ids(html)).toContain(panelId);
    for (const triggerId of labelledby) expect(ids(html)).toContain(triggerId);
    expect(html.match(/role="region"/g)).toHaveLength(2);
    // Closed panels stay mounted but hidden so aria-controls resolves.
    expect(html.match(/hidden=""/g)).toHaveLength(2);
    expect(html).toContain('aria-hidden="true"');
  });

  it('gives two accordions with the same item ids disjoint element ids', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        'div',
        null,
        React.createElement(Accordion, { items }),
        React.createElement(Accordion, { items }),
      ),
    );
    const all = ids(html);
    expect(all).toHaveLength(8);
    expect(new Set(all).size).toBe(8);
  });

  it('opens defaultOpenIds (first only in single mode) and disables items', () => {
    const single = renderToStaticMarkup(
      React.createElement(Accordion, { items, defaultOpenIds: ['fee', 'limit'] }),
    );
    expect(single.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(single.match(/hidden=""/g)).toHaveLength(1);

    const multiple = renderToStaticMarkup(
      React.createElement(Accordion, {
        items: [items[0], { ...items[1], disabled: true }],
        type: 'multiple' as const,
        defaultOpenIds: ['fee', 'limit', 'missing'],
      }),
    );
    // Disabled and unknown ids never start open.
    expect(multiple.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(multiple.match(/disabled=""/g)).toHaveLength(1);
  });

  it('shows a keyboard focus ring and disabled state in the shipped CSS', () => {
    for (const file of ['css/base/surfaces.css', 'css/atom-ui.css']) {
      const css = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      expect(css, file).toContain('.atom-accordion-trigger:focus-visible');
      expect(css, file).toContain('.atom-accordion-trigger:disabled');
      expect(css, file).toContain('.atom-accordion-content[hidden]');
    }
  });
});
