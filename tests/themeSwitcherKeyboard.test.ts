import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';

// Pattern audit (single-select keyboard/AT state): ToggleGroup/Rating expose
// a radiogroup with aria-checked and one roving Tab stop, but ThemeSwitcher's
// pills and floating theme list (82 themes) were plain buttons — the active
// theme was only a primary fill + check icon, invisible to a screen reader,
// and crossing the list cost one Tab per theme.
const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/ThemeSwitcher.tsx'), 'utf-8');

describe('ThemeSwitcher theme list keyboard/AT pattern', () => {
  it('pills render a labelled radiogroup with exactly one checked theme', () => {
    const html = renderToStaticMarkup(
      React.createElement(ThemeSwitcher, { variant: 'pills' } as never),
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="테마 선택"');
    const radios = html.match(/role="radio"/g)?.length ?? 0;
    expect(radios).toBeGreaterThan(1);
    expect(html.match(/aria-checked="true"/g)?.length).toBe(1);
    expect(html.match(/aria-checked="false"/g)?.length).toBe(radios - 1);
  });

  it('pills have a single Tab stop (the checked theme), the rest rove', () => {
    const html = renderToStaticMarkup(
      React.createElement(ThemeSwitcher, { variant: 'pills' } as never),
    );
    expect(html.match(/tabindex="0"/g)?.length).toBe(1);
    const radios = html.match(/role="radio"/g)?.length ?? 0;
    expect(html.match(/tabindex="-1"/g)?.length).toBe(radios - 1);
    // The Tab stop is the checked radio, like ToggleGroup/Rating.
    expect(html).toMatch(/role="radio"[^>]*aria-checked="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-checked="true"/);
  });

  it('both lists share Arrow/Home/End + typeahead focus movement', () => {
    expect(src).toContain("from './keyboardNav'");
    expect(src).toContain('nextNavIndex(event.key, index, availableThemes.length)');
    expect(src).toContain('typeaheadIndex(');
    // Floating list and pills both wire the shared radio props.
    expect(src.match(/themeRadioProps\(theme, index\)/g)?.length).toBe(2);
  });
});
