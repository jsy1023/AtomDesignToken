import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { Slider } from '../components/ui/Slider';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Switch } from '../components/ui/Switch';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { Checkbox } from '../components/ui/Checkbox';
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

// Pattern audit (form error display, group controls): Switch/Radio/
// Rating/ToggleGroup had no error/helperText at all and Checkbox had
// error but no helperText, so a required choice could not explain
// itself before or after a failed submit.
describe('group controls show validation errors', () => {
  it('Switch renders error with aria-invalid and describedby', () => {
    const html = renderToStaticMarkup(React.createElement(Switch, {
      label: '알림', error: '알림을 켜야 합니다',
    } as never));
    expect(html).toContain('알림을 켜야 합니다');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Switch renders helperText when there is no error', () => {
    const html = renderToStaticMarkup(React.createElement(Switch, {
      label: '알림', helperText: '언제든 끌 수 있습니다',
    } as never));
    expect(html).toContain('언제든 끌 수 있습니다');
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('RadioGroup renders error on the radiogroup', () => {
    const html = renderToStaticMarkup(React.createElement(RadioGroup, {
      'aria-label': '배송', options, error: '배송 방법을 선택하세요',
    } as never));
    expect(html).toContain('배송 방법을 선택하세요');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Rating renders helperText and error', () => {
    const help = renderToStaticMarkup(React.createElement(Rating, {
      label: '만족도', helperText: '별을 눌러 평가하세요',
    } as never));
    expect(help).toContain('별을 눌러 평가하세요');
    const err = renderToStaticMarkup(React.createElement(Rating, {
      label: '만족도', error: '평점을 선택하세요',
    } as never));
    expect(err).toContain('평점을 선택하세요');
    expect(err).toContain('aria-invalid="true"');
    expect(err).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('ToggleGroup renders error on the radiogroup', () => {
    const html = renderToStaticMarkup(React.createElement(ToggleGroup, {
      label: '기간', options, error: '기간을 선택하세요',
    } as never));
    expect(html).toContain('기간을 선택하세요');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toMatch(/aria-describedby="[^"]*-message"/);
  });

  it('Checkbox renders helperText when there is no error, error wins over it', () => {
    const help = renderToStaticMarkup(React.createElement(Checkbox, {
      label: '동의', helperText: '필수 항목입니다',
    } as never));
    expect(help).toContain('필수 항목입니다');
    expect(help).toMatch(/aria-describedby="[^"]*-message"/);
    const err = renderToStaticMarkup(React.createElement(Checkbox, {
      label: '동의', helperText: '필수 항목입니다', error: '동의해야 합니다',
    } as never));
    expect(err).toContain('동의해야 합니다');
    expect(err).not.toContain('필수 항목입니다');
    expect(err).toContain('aria-invalid="true"');
  });

  it('manifest exposes error/helperText for group controls', () => {
    for (const id of ['switch', 'radio', 'rating', 'toggle-group', 'checkbox']) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('error');
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('helperText');
    }
  });
});
