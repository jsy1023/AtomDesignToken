import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chart } from '../components/ui/Chart';

// Pattern audit (composite keyboard navigation): Calendar/Rating/ToggleGroup/
// Tree/Tabs use a roving tabindex (one Tab stop, arrows move inside), but
// every Chart bar/point was its own Tab stop with no arrow movement — a
// 100-point chart cost 100 Tabs to cross and keyboard users could not step
// point to point.
const data = Array.from({ length: 5 }, (_, i) => ({ label: `${i + 1}월`, value: (i + 1) * 10 }));
const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Chart.tsx'), 'utf-8');

function tabStops(html: string): number {
  return html.match(/tabindex="0"/g)?.length ?? 0;
}

describe('Chart keyboard navigation', () => {
  it('bar chart has a single Tab stop, the rest rove', () => {
    const html = renderToStaticMarkup(React.createElement(Chart, { type: 'bar', data } as never));
    expect(tabStops(html)).toBe(1);
    expect(html.match(/tabindex="-1"/g)?.length).toBe(data.length - 1);
  });

  it('line/area chart has a single Tab stop, the rest rove', () => {
    for (const type of ['line', 'area']) {
      const html = renderToStaticMarkup(React.createElement(Chart, { type, data } as never));
      expect(tabStops(html)).toBe(1);
      expect(html.match(/tabindex="-1"/g)?.length).toBe(data.length - 1);
    }
  });

  it('disabled chart has no Tab stop', () => {
    const html = renderToStaticMarkup(
      React.createElement(Chart, { type: 'bar', data, disabled: true } as never),
    );
    expect(tabStops(html)).toBe(0);
  });

  it('Arrow/Home/End move focus between points via the shared nav helper', () => {
    expect(src).toContain("from './keyboardNav'");
    expect(src).toContain('nextNavIndex(e.key, i, points.length)');
    expect(src).toContain('pointRefs.current[next]?.focus()');
    // Hover/focus still drives the tooltip for the focused point.
    expect(src).toContain('onFocus={() => onPointFocus(i)}');
  });
});
