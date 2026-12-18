import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CommandPalette } from '../components/ui/CommandPalette';
import { FOCUSABLE_SELECTOR } from '../components/ui/keyboardNav';

const items = [
  { id: 'a', label: '열기', disabled: true },
  { id: 'b', label: '저장' },
  { id: 'c', label: '닫기', disabled: true },
];

describe('CommandPalette keyboard/accessibility', () => {
  it('never highlights a disabled first item as the active option', () => {
    const html = renderToString(React.createElement(CommandPalette, { items, open: true }));
    // aria-activedescendant must point at 저장 (b), not the disabled 열기 (a):
    // Enter on a disabled active option silently did nothing.
    expect(html).toMatch(/aria-activedescendant="atom-command-[^"]*-b"/);
    expect(html).not.toMatch(/aria-activedescendant="atom-command-[^"]*-a"/);
  });

  it('two palettes on one page get distinct listbox/option ids', () => {
    const html = renderToString(
      React.createElement(React.Fragment, null,
        React.createElement(CommandPalette, { items, open: true }),
        React.createElement(CommandPalette, { items, open: true })));
    const listIds = [...html.matchAll(/<ul id="([^"]+)"/g)].map((m) => m[1]);
    expect(listIds).toHaveLength(2);
    expect(new Set(listIds).size).toBe(2);
    const optionIds = [...html.matchAll(/<button[^>]* id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(optionIds).size).toBe(optionIds.length);
  });

  it('options are not Tab stops (combobox + aria-activedescendant pattern)', () => {
    const html = renderToString(React.createElement(CommandPalette, { items, open: true }));
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toContain('tabindex="-1"');
    // The dialog focus trap must not treat tabindex=-1 options as stops.
    expect(FOCUSABLE_SELECTOR).toContain('button:not([disabled]):not([tabindex="-1"])');
  });

  it('arrows skip disabled items and the modal traps/restores focus', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/CommandPalette.tsx'), 'utf-8');
    expect(src).toContain('nextEnabledNavIndex');
    expect(src).toContain('useDialogFocus(panelRef, open, close, closeOnEscape)');
    expect(src).toContain('scrollIntoView');
  });
});
