import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Chart } from '../components/ui/Chart';

// Found by rendering a bar chart with losses: multiplicative axis padding
// (-100 * 0.95) put the floor above the data, bars were drawn from the plot
// bottom instead of zero, the first bar was clipped at x<0, and values were
// only reachable by mouse hover.
const data = [
  { label: 'Jan', value: -100 },
  { label: 'Feb', value: 50 },
  { label: 'Mar', value: -20 },
];

function rects(html: string) {
  return [...html.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)].map(
    (m) => ({ x: Number(m[1]), y: Number(m[2]), width: Number(m[3]), height: Number(m[4]) }),
  );
}

describe('Chart negative values and keyboard access', () => {
  it('draws negative bars below the zero baseline, unclipped', () => {
    const html = renderToStaticMarkup(React.createElement(Chart, { type: 'bar', height: 200, data }));
    const bars = rects(html);
    expect(bars).toHaveLength(3);
    for (const bar of bars) {
      expect(bar.x).toBeGreaterThanOrEqual(36); // inside the plot, not clipped
      expect(bar.x + bar.width).toBeLessThanOrEqual(576);
      expect(bar.y).toBeGreaterThanOrEqual(20);
      expect(bar.y + bar.height).toBeLessThanOrEqual(170);
    }
    // Jan (-100) hangs below zero and is taller than Mar (-20);
    // Feb (50) rises above the same baseline Jan starts from.
    expect(bars[0].height).toBeGreaterThan(bars[2].height * 3);
    expect(bars[0].y).toBeCloseTo(bars[1].y + bars[1].height, 1);
    expect(bars[2].y).toBeCloseTo(bars[0].y, 1);
  });

  it('makes every bar and point keyboard-focusable with its value', () => {
    const bar = renderToStaticMarkup(React.createElement(Chart, { type: 'bar', data }));
    expect(bar).toContain('tabindex="0"');
    expect(bar).toContain('aria-label="Jan: -100"');
    const line = renderToStaticMarkup(React.createElement(Chart, { type: 'line', data }));
    expect(line).toContain('aria-label="Feb: 50"');
    // The chart itself summarizes the data instead of a generic label,
    // and an explicit aria-label still wins.
    expect(line).toContain('aria-label="line chart: Jan -100, Feb 50, Mar -20"');
    const named = renderToStaticMarkup(
      React.createElement(Chart, { type: 'line', data, 'aria-label': '월별 손익' }),
    );
    expect(named).toContain('aria-label="월별 손익"');
  });

  it('ignores non-finite values instead of emitting NaN paths', () => {
    const html = renderToStaticMarkup(
      React.createElement(Chart, {
        type: 'line',
        data: [{ label: 'Jan', value: Number.NaN }, { label: 'Feb', value: 10 }],
      }),
    );
    expect(html).not.toContain('NaN');
    expect(html).toContain('Feb 10');
    const empty = renderToStaticMarkup(
      React.createElement(Chart, { data: [{ label: 'Jan', value: Number.POSITIVE_INFINITY }] }),
    );
    expect(empty).toContain('No chart data available');
  });
});
