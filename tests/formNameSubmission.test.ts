import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../components/ui/Switch';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';

// Pattern audit (form submission): Select/Combobox/TokenSelect/Slider
// carry their value into a form submit via `name`, but Switch, Rating
// and ToggleGroup had no name prop at all — a settings form built from
// generated screens silently lost those values on submit. Slider had
// name on the component but the manifest never exposed it, so a plan
// could not set it either.
describe('form controls submit via name', () => {
  it('Switch carries checked state into form submission via name', () => {
    const on = renderToStaticMarkup(React.createElement(Switch, {
      label: '알림', name: 'notifications', defaultChecked: true,
    } as never));
    expect(on).toContain('type="hidden"');
    expect(on).toContain('name="notifications"');
    expect(on).toContain('value="true"');
    const off = renderToStaticMarkup(React.createElement(Switch, {
      label: '알림', name: 'notifications',
    } as never));
    expect(off).toContain('value="false"');
  });

  it('Rating carries its score into form submission via name', () => {
    const html = renderToStaticMarkup(React.createElement(Rating, {
      label: '평점', name: 'score', defaultValue: 4,
    } as never));
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="score"');
    expect(html).toContain('value="4"');
  });

  it('ToggleGroup carries the chosen value into form submission via name', () => {
    const html = renderToStaticMarkup(React.createElement(ToggleGroup, {
      label: '기간', name: 'period', defaultValue: 'week',
      options: [{ value: 'day', label: '일간' }, { value: 'week', label: '주간' }],
    } as never));
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="period"');
    expect(html).toContain('value="week"');
  });

  it('manifest exposes name for every value-holding form control', () => {
    for (const id of ['switch', 'toggle-group', 'rating', 'slider']) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('name');
    }
  });
});
