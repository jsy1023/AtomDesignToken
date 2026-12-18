import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  Calendar,
  calendarViewDateForSelectedChange,
  validCalendarDate,
} from '../components/ui/Calendar';

describe('Calendar controlled selected sync', () => {
  it('moves the view when selected changes to another month from outside', () => {
    const prev = new Date(2026, 11, 17).getTime();
    const next = calendarViewDateForSelectedChange(prev, new Date(2027, 2, 15));
    expect(next?.getFullYear()).toBe(2027);
    expect(next?.getMonth()).toBe(2);
  });

  it('does not yank back hand navigation when selected is unchanged', () => {
    const selected = new Date(2026, 11, 17);
    // Same moment, fresh object (parent re-render): no view change.
    expect(calendarViewDateForSelectedChange(selected.getTime(), new Date(selected))).toBeNull();
    expect(calendarViewDateForSelectedChange(selected.getTime(), undefined)).toBeNull();
    expect(calendarViewDateForSelectedChange(undefined, undefined)).toBeNull();
  });

  it('an invalid selected date is no selection, not a NaN calendar', () => {
    expect(validCalendarDate(new Date('not-a-date'))).toBeUndefined();
    expect(calendarViewDateForSelectedChange(undefined, new Date('not-a-date'))).toBeNull();
    const html = renderToString(
      React.createElement(Calendar, { selected: new Date('not-a-date') }),
    );
    expect(html).not.toContain('NaN');
    expect(html).toMatch(/atom-calendar-title[^>]*>\d{4}년 \d{1,2}월</);
    expect(html).not.toContain('aria-pressed="true"');
  });

  it('component wires the sync without stealing focus', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'components/ui/Calendar.tsx'),
      'utf-8',
    );
    expect(src).toContain('calendarViewDateForSelectedChange(previousSelectedTime.current, selected)');
    expect(src).toContain('setCurrentDate(next)');
    expect(src).toContain('setFocusedDate(next)');
  });
});
