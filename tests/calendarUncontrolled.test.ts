import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Calendar } from '../components/ui/Calendar';

// Generated screens emit <Calendar /> with no parent state. Selection was
// read only from the `selected` prop, so clicking a day never highlighted
// it and aria-pressed stayed false — the pick was invisible.
describe('Calendar uncontrolled selection', () => {
  it('defaultSelected highlights the day and opens on its month', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, { defaultSelected: new Date(2027, 2, 15) }),
    );
    expect(html).toContain('atom-calendar-day-selected');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toMatch(/atom-calendar-title[^>]*>2027년 3월</);
  });

  it('controlled selected still wins over defaultSelected', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, {
        selected: new Date(2027, 2, 15),
        defaultSelected: new Date(2026, 11, 17),
      }),
    );
    expect(html).toMatch(/atom-calendar-title[^>]*>2027년 3월</);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it('an invalid defaultSelected is no selection, not a NaN calendar', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, { defaultSelected: new Date('not-a-date') }),
    );
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('aria-pressed="true"');
  });

  it('clicking a day updates internal selection only when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Calendar.tsx'), 'utf-8');
    expect(src).toContain('if (selected === undefined) setUncontrolledSelected(d);');
    expect(src).toContain('onSelect?.(d);');
  });
});
