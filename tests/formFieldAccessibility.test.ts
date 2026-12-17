import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Checkbox } from '../components/ui/Checkbox';
import { DatePicker } from '../components/ui/DatePicker';

// Form fields rendered their error/helper text as loose spans: no id, no
// aria-describedby, so screen readers never announced why a field was
// invalid. Textarea's label had no htmlFor at all, so clicking the label
// did not focus the field and the field had no accessible name from it.
// Checkbox showed an error without aria-invalid.

function attr(html: string, name: string): string | undefined {
  return html.match(new RegExp(`${name}="([^"]+)"`))?.[1];
}

describe('form field labelling and descriptions', () => {
  it('Input connects its error text with aria-describedby', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { label: '이메일', error: '형식이 올바르지 않습니다' }),
    );
    const describedBy = attr(html, 'aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toContain('aria-invalid="true"');
  });

  it('Input connects helper text and keeps a user aria-describedby', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, {
        label: '이름',
        helperText: '실명을 입력하세요',
        'aria-describedby': 'external-hint',
      }),
    );
    const describedBy = attr(html, 'aria-describedby') ?? '';
    expect(describedBy.split(' ')).toContain('external-hint');
    const own = describedBy.split(' ').find((id) => id !== 'external-hint');
    expect(own).toBeTruthy();
    expect(html).toContain(`id="${own}"`);
  });

  it('Textarea label focuses the field (htmlFor matches id)', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, { label: '소개', maxLength: 100, value: 'hi' }),
    );
    const htmlFor = attr(html, 'for');
    expect(htmlFor).toBeTruthy();
    expect(html).toContain(`id="${htmlFor}"`);
    // The character counter is announced as the field description.
    const describedBy = attr(html, 'aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
  });

  it('Textarea keeps an explicit id', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, { label: '소개', id: 'bio' }),
    );
    expect(html).toContain('for="bio"');
    expect(html).toContain('id="bio"');
  });

  it('Checkbox marks invalid and describes description + error', () => {
    const html = renderToStaticMarkup(
      React.createElement(Checkbox, {
        label: '동의',
        description: '필수 항목',
        error: '동의가 필요합니다',
      }),
    );
    expect(html).toContain('aria-invalid="true"');
    const ids = (attr(html, 'aria-describedby') ?? '').split(' ').filter(Boolean);
    expect(ids).toHaveLength(2);
    for (const id of ids) expect(html).toContain(`id="${id}"`);
  });

  it('DatePicker connects its error text with aria-describedby', () => {
    const html = renderToStaticMarkup(
      React.createElement(DatePicker, { label: '날짜', error: '날짜를 선택하세요' }),
    );
    const describedBy = attr(html, 'aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toContain('aria-invalid="true"');
  });
});
