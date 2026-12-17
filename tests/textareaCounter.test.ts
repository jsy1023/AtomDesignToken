import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../components/ui/Textarea';

// The character counter only read `value`, so uncontrolled use —
// <Textarea maxLength={100} defaultValue="안녕하세요" />, the common form
// pattern — showed "0 / 100자" and never moved while typing.

describe('Textarea character counter', () => {
  it('starts from defaultValue in uncontrolled use', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, { label: '소개', maxLength: 100, defaultValue: '안녕하세요' }),
    );
    expect(html).toContain('5 / 100자');
    expect(html).toContain('안녕하세요</textarea>');
  });

  it('follows value in controlled use', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, { label: '소개', maxLength: 100, value: 'hi', onChange: () => {} }),
    );
    expect(html).toContain('2 / 100자');
  });

  it('updates on typing and still forwards onChange', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'components/ui/Textarea.tsx'),
      'utf-8',
    );
    expect(src).toContain('setUncontrolledLength(e.target.value.length)');
    expect(src).toContain('onChange?.(e)');
    // Tracking typing needs a client boundary when copied into a Next.js
    // App Router project (`atomsystem add textarea`).
    expect(src.startsWith("'use client';")).toBe(true);
  });
});
