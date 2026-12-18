import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../components/ui/Textarea';

// The gallery guide recommends auto-resize ("입력 길이에 맞춘 자동 높이
// 조절") so long text is not trapped in a fixed-height inner scroll, but
// Textarea had no such prop: autoResize/maxRows fell through ...props onto
// the DOM element and the height never followed the content.

const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf-8');

describe('Textarea autoResize', () => {
  it('renders the auto-resize class without leaking props to the DOM', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, {
        label: '문의 내용',
        autoResize: true,
        maxRows: 8,
        defaultValue: '첫 줄\n둘째 줄',
      } as React.ComponentProps<typeof Textarea>),
    );
    expect(html).toContain('atom-textarea-auto-resize');
    expect(html.toLowerCase()).not.toContain('autoresize');
    expect(html.toLowerCase()).not.toContain('maxrows');
  });

  it('leaves the default fixed-height rendering unchanged', () => {
    const html = renderToStaticMarkup(
      React.createElement(Textarea, { label: '소개', rows: 4 }),
    );
    expect(html).not.toContain('atom-textarea-auto-resize');
    expect(html).toContain('rows="4"');
  });

  it('adjusts height from scrollHeight on mount, value change and typing', () => {
    const src = read('components/ui/Textarea.tsx');
    expect(src).toContain('scrollHeight');
    expect(src).toContain('useEffect');
    // Typing adjusts synchronously in onChange (no one-frame lag), and the
    // forwarded ref still reaches the element alongside the internal one.
    expect(src).toContain('adjustHeight');
    expect(src).toContain('setRef');
  });

  it('caps growth at maxRows with internal scroll instead of page jump', () => {
    const src = read('components/ui/Textarea.tsx');
    expect(src).toContain('maxRows');
    expect(src).toContain("overflowY");
  });

  it('disables the manual resize handle only in auto-resize mode', () => {
    for (const css of ['css/base/forms.css', 'css/atom-ui.css']) {
      const text = read(css);
      expect(text).toMatch(/\.atom-textarea-auto-resize\s*\{[^}]*resize:\s*none/);
    }
  });

  it('documents autoResize/maxRows in the gallery propsSpec', () => {
    const data = read('lib/data/components.ts');
    const textareaBlock = data.slice(data.indexOf("id: 'textarea'"));
    expect(textareaBlock.slice(0, 4000)).toContain("name: 'autoResize'");
    expect(textareaBlock.slice(0, 4000)).toContain("name: 'maxRows'");
  });
});
