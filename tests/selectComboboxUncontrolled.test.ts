import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';

// Same dead-control pattern Switch/Radio/ToggleGroup had: Select and
// Combobox take an optional `value` but keep no internal state, so the
// plan-generated screens (mobile-detail-form, settings) render
// `<Select label="분류" options={...} />` with no value/onChange and
// picking an option never shows — the trigger stays on the placeholder.
// Neither could join a form submit either (no name).
const OPTIONS = [
  { value: 'general', label: '일반' },
  { value: 'notice', label: '공지' },
];

describe('Select/Combobox work uncontrolled', () => {
  it('Select shows defaultValue without a controlled value', () => {
    const html = renderToStaticMarkup(React.createElement(Select, {
      options: OPTIONS, defaultValue: 'notice', label: '분류',
    } as never));
    expect(html).toContain('<span>공지</span>');
    expect(html).not.toContain('선택하세요');
  });

  it('Select controlled value still wins over defaultValue', () => {
    const html = renderToStaticMarkup(React.createElement(Select, {
      options: OPTIONS, value: 'general', defaultValue: 'notice', label: '분류',
    } as never));
    expect(html).toContain('<span>일반</span>');
  });

  it('Select pick updates internal state when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Select.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(opt.value);');
  });

  it('Select carries its value into form submission via name', () => {
    const html = renderToStaticMarkup(React.createElement(Select, {
      options: OPTIONS, defaultValue: 'notice', label: '분류', name: 'category',
    } as never));
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="category"');
    expect(html).toContain('value="notice"');
  });

  it('Combobox shows defaultValue label without a controlled value', () => {
    const html = renderToStaticMarkup(React.createElement(Combobox, {
      options: OPTIONS, defaultValue: 'notice', label: '분류',
    } as never));
    expect(html).toContain('value="공지"');
  });

  it('Combobox pick updates internal state and name submits the value, not the label', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Combobox.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(opt.value);');
    const html = renderToStaticMarkup(React.createElement(Combobox, {
      options: OPTIONS, defaultValue: 'notice', label: '분류', name: 'category',
    } as never));
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="category"');
    expect(html).toContain('value="notice"');
  });
});
