import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { Slider } from '../components/ui/Slider';
import { TokenSelect } from '../components/ui/TokenSelect';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';

// Pattern audit (form error display): Input/DatePicker/Checkbox accept
// error (+ helperText), but the other field-like controls had no way to
// show a validation failure — no message, no aria-invalid — so a form
// built from them could not tell the user what to fix.
const options = [{ value: 'a', label: 'A' }];

describe('field controls show validation errors', () => {
  it('Textarea renders error with aria-invalid and describedby', () => {
    const html = renderToStaticMarkup(React.createElement(Textarea, {
      label: '소개', error: '필수 입력입니다',
    } as never));
    expect(html).toContain('필수 입력입니다');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Textarea renders helperText when there is no error', () => {
    const html = renderToStaticMarkup(React.createElement(Textarea, {
      label: '소개', helperText: '200자 이내',
    } as never));
    expect(html).toContain('200자 이내');
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('Select renders error on the trigger', () => {
    const html = renderToStaticMarkup(React.createElement(Select, {
      label: '지역', options, error: '지역을 선택하세요',
    } as never));
    expect(html).toContain('지역을 선택하세요');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Combobox renders error on the input', () => {
    const html = renderToStaticMarkup(React.createElement(Combobox, {
      label: '도시', options, error: '도시를 선택하세요',
    } as never));
    expect(html).toContain('도시를 선택하세요');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Slider renders helperText and error', () => {
    const help = renderToStaticMarkup(React.createElement(Slider, {
      label: '볼륨', helperText: '0에서 100 사이',
    } as never));
    expect(help).toContain('0에서 100 사이');
    const err = renderToStaticMarkup(React.createElement(Slider, {
      label: '볼륨', error: '범위를 벗어났습니다',
    } as never));
    expect(err).toContain('범위를 벗어났습니다');
    expect(err).toContain('aria-invalid="true"');
  });

  it('TokenSelect renders error on the trigger', () => {
    const html = renderToStaticMarkup(React.createElement(TokenSelect, {
      label: '색상', options: [{ id: '--atom-palette-blue-500', name: 'Blue 500', value: '#3b82f6' }],
      error: '토큰을 선택하세요',
    } as never));
    expect(html).toContain('토큰을 선택하세요');
    expect(html).toContain('aria-invalid="true"');
  });

  it('manifest exposes error/helperText for field controls', () => {
    for (const id of ['textarea', 'select', 'combobox', 'token-select', 'slider']) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('error');
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('helperText');
    }
  });
});
