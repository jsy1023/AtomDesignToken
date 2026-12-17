import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DatePicker } from '../components/ui/DatePicker';

// DatePicker wrapped the label, the input AND the error/helper message in
// one <label>, so the input's accessible name included the error text
// ("날짜 * 지난 날짜는 고를 수 없습니다") and clicking the message
// focused the field. It also had no id / aria-label / defaultValue, so an
// external <label htmlFor> could not target it, a label-less field had no
// accessible name at all, and an uncontrolled initial value was impossible
// (value without onChange renders a read-only controlled input).
const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(DatePicker, props as never));

describe('DatePicker label contract', () => {
  it('connects the visible label to the input with htmlFor/id', () => {
    const html = render({ label: '날짜', id: 'trip-date' });
    expect(html).toContain('<label for="trip-date"');
    expect(html).toContain('id="trip-date"');
  });

  it('keeps error/helper text out of the label element', () => {
    const html = render({ label: '날짜', error: '지난 날짜는 고를 수 없습니다' });
    const labelEnd = html.indexOf('</label>');
    expect(labelEnd).toBeGreaterThan(-1);
    expect(html.slice(0, labelEnd)).not.toContain('지난 날짜는 고를 수 없습니다');
    // …but the message is still wired as the description.
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toContain('aria-invalid="true"');
  });

  it('supports aria-label when there is no visible label', () => {
    const html = render({ 'aria-label': '출발 날짜' });
    expect(html).toContain('aria-label="출발 날짜"');
    expect(html).not.toContain('<label');
  });

  it('supports an uncontrolled defaultValue', () => {
    const html = render({ label: '날짜', defaultValue: '2027-09-11', name: 'depart' });
    expect(html).toContain('value="2027-09-11"');
    expect(html).toContain('name="depart"');
  });

  it('preserves a caller aria-describedby alongside the message', () => {
    const html = render({ label: '날짜', helperText: '주말 제외', 'aria-describedby': 'hint-1' });
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1] ?? '';
    expect(describedBy.split(' ')).toContain('hint-1');
    expect(describedBy.split(' ').length).toBe(2);
  });

  it('marks the required asterisk decorative (required attr conveys it)', () => {
    const html = render({ label: '날짜', required: true });
    expect(html).toContain('required=""');
    expect(html).toContain('aria-hidden="true"');
  });

  it('disabled state is visible in CSS, not only in the attribute', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf8');
    expect(css).toMatch(/\.atom-date-picker-input:disabled\s*\{[^}]*opacity/);
  });
});
