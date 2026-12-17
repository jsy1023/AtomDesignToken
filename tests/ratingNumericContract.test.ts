import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rating } from '../components/ui/Rating';

// Rating derived fill, checked state and the keyboard tab stop from the
// raw value, so a fractional average (the common display case, e.g.
// 3.5) filled 4 stars with none checked and no tabbable star at all —
// keyboard users could not enter the group. Out-of-range values showed
// "7/5", NaN showed "NaN/5", a non-positive max rendered an empty
// radiogroup, and each star announced only its bare number ("1").
const noop = () => {};
const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(Rating, props as never));
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe('Rating numeric contract', () => {
  it('fractional average rounds fill/checked and keeps one tab stop', () => {
    const html = render({ value: 3.5, onChange: noop, label: '평점' });
    expect(count(html, 'atom-rating-filled')).toBe(4);
    expect(count(html, 'aria-checked="true"')).toBe(1);
    expect(count(html, 'tabindex="0"')).toBe(1);
    expect(html).toContain('3.5/5');
  });

  it('fraction below .5 rounds down instead of ceiling the fill', () => {
    const html = render({ value: 3.1, onChange: noop });
    expect(count(html, 'atom-rating-filled')).toBe(3);
    expect(count(html, 'tabindex="0"')).toBe(1);
  });

  it('clamps value above max and below zero', () => {
    const over = render({ value: 7, onChange: noop, label: '평점' });
    expect(count(over, 'atom-rating-filled')).toBe(5);
    expect(count(over, 'aria-checked="true"')).toBe(1);
    expect(over).toContain('5/5');
    expect(over).not.toContain('7/5');

    const under = render({ value: -2, onChange: noop, label: '평점' });
    expect(count(under, 'atom-rating-filled')).toBe(0);
    expect(count(under, 'aria-checked="true"')).toBe(0);
    expect(count(under, 'tabindex="0"')).toBe(1);
    expect(under).toContain('0/5');
  });

  it('NaN value renders as no rating, never "NaN/5"', () => {
    const html = render({ value: NaN, onChange: noop, label: '평점' });
    expect(html).not.toContain('NaN');
    expect(count(html, 'tabindex="0"')).toBe(1);
    expect(html).toContain('0/5');
  });

  it('non-positive or NaN max falls back to 5 stars', () => {
    for (const max of [0, -3, NaN]) {
      const html = render({ value: 2, max, onChange: noop });
      expect(count(html, 'role="radio"')).toBe(5);
    }
    const fractional = render({ value: 2, max: 4.9, onChange: noop });
    expect(count(fractional, 'role="radio"')).toBe(4);
  });

  it('stars announce score in context and group defaults to Korean label', () => {
    const html = render({ value: 3, onChange: noop });
    expect(html).toContain('aria-label="평점"');
    expect(html).toContain('aria-label="5점 만점에 3점"');
    expect(html).not.toContain('aria-label="3"');
  });

  it('focus ring exists for keyboard navigation', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../css/base/surfaces.css'),
      'utf-8',
    );
    expect(css).toMatch(/\.atom-rating-star:focus-visible\s*\{[^}]*outline/);
  });
});
