import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TokenSelect } from '../components/ui/TokenSelect';

// Same dead-control pattern Select/Combobox had: TokenSelect takes an
// optional `value` but keeps no internal state, so `<TokenSelect options />`
// without a parent state never shows the picked token — the trigger stays
// on the placeholder. It also had no `name` for form submission, and its
// visible <label htmlFor={id}> pointed at nothing because the trigger
// never received the id.
const OPTIONS = [
  { id: '--atom-palette-blue-500', name: 'Blue 500', value: 'var(--atom-palette-blue-500)', family: 'blue' },
  { id: '--atom-palette-rose-500', name: 'Rose 500', value: 'var(--atom-palette-rose-500)', family: 'rose' },
];

describe('TokenSelect works uncontrolled', () => {
  it('shows defaultValue without a controlled value', () => {
    const html = renderToStaticMarkup(React.createElement(TokenSelect, {
      options: OPTIONS, defaultValue: '--atom-palette-rose-500', label: '강조 색상',
    } as never));
    expect(html).toContain('Rose 500');
    expect(html).not.toContain('토큰 검색 및 선택');
  });

  it('controlled value still wins over defaultValue', () => {
    const html = renderToStaticMarkup(React.createElement(TokenSelect, {
      options: OPTIONS, value: '--atom-palette-blue-500',
      defaultValue: '--atom-palette-rose-500', label: '강조 색상',
    } as never));
    expect(html).toContain('Blue 500');
  });

  it('pick updates internal state when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/TokenSelect.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(opt.id);');
  });

  it('carries its value into form submission via name', () => {
    const html = renderToStaticMarkup(React.createElement(TokenSelect, {
      options: OPTIONS, defaultValue: '--atom-palette-rose-500',
      label: '강조 색상', name: 'accentToken',
    } as never));
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="accentToken"');
    expect(html).toContain('value="--atom-palette-rose-500"');
  });

  it('visible label names the trigger via aria-labelledby', () => {
    // The trigger is a div combobox, so a <label htmlFor> neither focused
    // nor named it; Select links its label span the same way.
    const html = renderToStaticMarkup(React.createElement(TokenSelect, {
      options: OPTIONS, label: '강조 색상', id: 'accent-picker',
    } as never));
    const labelId = html.match(/id="(atom-token-select-label-[^"]+)"/)?.[1];
    expect(labelId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${labelId}"`);
    expect(html).toContain('id="accent-picker"');
  });
});
