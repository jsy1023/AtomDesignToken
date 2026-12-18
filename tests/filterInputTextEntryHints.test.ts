import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Combobox } from '../components/ui/Combobox';
import { CommandPalette } from '../components/ui/CommandPalette';

// Pattern audit (filter-input text-entry hints): the three internal
// filter/search inputs (Combobox query, CommandPalette query, TokenSelect
// token search) set autoComplete="off" but no spellCheck / autoCapitalize /
// autoCorrect. Their text is a lookup key, not prose: on mobile the first
// letter gets capitalized, autocorrect rewrites a token/command name into a
// dictionary word so the filter matches nothing, and desktop browsers paint
// red spellcheck squiggles under ids like "blue-500". Enter picks the active
// match in all three, so the mobile return key should say so (enterKeyHint).
describe('internal filter inputs opt out of prose text entry', () => {
  it('Combobox query input disables spellcheck/autocapitalize/autocorrect', () => {
    const html = renderToStaticMarkup(
      React.createElement(Combobox, {
        options: [{ value: 'blue-500', label: 'Blue 500' }],
        label: '색상',
      } as never),
    );
    expect(html).toContain('spellCheck="false"');
    expect(html).toContain('autoCapitalize="none"');
    expect(html).toContain('autoCorrect="off"');
    expect(html).toContain('enterKeyHint="done"');
  });

  it('CommandPalette query input disables spellcheck/autocapitalize/autocorrect', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        items: [{ id: 'open', label: '열기' }],
        open: true,
      } as never),
    );
    expect(html).toContain('spellCheck="false"');
    expect(html).toContain('autoCapitalize="none"');
    expect(html).toContain('autoCorrect="off"');
    expect(html).toContain('enterKeyHint="go"');
  });

  it('TokenSelect search input disables spellcheck/autocapitalize/autocorrect', () => {
    // The search box only mounts while the popover is open (internal state,
    // no SSR path), so pin the props on the source like dialogFocusTrap does.
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'components/ui/TokenSelect.tsx'),
      'utf-8',
    );
    const searchInput = source.slice(source.indexOf('<Input', source.indexOf('Search Bar Header')));
    const block = searchInput.slice(0, searchInput.indexOf('/>'));
    expect(block).toContain('spellCheck={false}');
    expect(block).toContain('autoCapitalize="none"');
    expect(block).toContain('autoCorrect="off"');
    expect(block).toContain('enterKeyHint="done"');
  });
});
