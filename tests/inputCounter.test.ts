import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from '../components/ui/Input';

// Pattern audit (character counter): Textarea shows "n / max자" with an
// aria-describedby link when maxLength is set, but Input silently stops
// accepting keystrokes at the limit — the user cannot tell why typing
// stopped, and assistive tech never hears the limit.
const REPO = path.resolve(__dirname, '..');

describe('Input character counter', () => {
  it('renders a counter linked via aria-describedby when maxLength is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { id: 'title', label: '제목', maxLength: 20, defaultValue: '안녕' }),
    );
    expect(html).toContain('atom-input-counter');
    expect(html).toContain('2 / 20자');
    expect(html).toContain('id="title-counter"');
    expect(html).toContain('aria-describedby="title-counter"');
    expect(html).toContain('maxLength="20"');
  });

  it('counts the controlled value and localizes the counter', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { id: 't', maxLength: 10, value: 'hello', locale: 'ja', onChange: () => {} }),
    );
    expect(html).toContain('5 / 10文字');
  });

  it('keeps message and counter ids together in aria-describedby', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input, { id: 't', maxLength: 10, helperText: '짧게 쓰세요' }),
    );
    expect(html).toContain('aria-describedby="t-message t-counter"');
  });

  it('shows no counter without maxLength or for non-text types', () => {
    const plain = renderToStaticMarkup(React.createElement(Input, { id: 'a' }));
    expect(plain).not.toContain('atom-input-counter');
    const number = renderToStaticMarkup(
      React.createElement(Input, { id: 'b', type: 'number', maxLength: 5 }),
    );
    expect(number).not.toContain('atom-input-counter');
    const checkbox = renderToStaticMarkup(
      React.createElement(Input, { id: 'c', type: 'checkbox', maxLength: 5 }),
    );
    expect(checkbox).not.toContain('atom-input-counter');
  });

  it('ships the counter style in base and bundled CSS', () => {
    for (const file of ['css/base/forms.css', 'css/atom-ui.css']) {
      const css = fs.readFileSync(path.join(REPO, file), 'utf-8');
      expect(css, file).toContain('.atom-input-counter');
    }
  });
});
