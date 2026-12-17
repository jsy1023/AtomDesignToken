import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { nextEnabledNavIndex } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

describe('DropdownMenu keyboard navigation', () => {
  it('arrows skip disabled items and wrap, Home/End land on enabled ends', () => {
    const disabled = [false, true, false, true];
    expect(nextEnabledNavIndex('ArrowDown', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('ArrowDown', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('ArrowUp', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('Home', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('End', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('Enter', 0, disabled)).toBeNull();
    expect(nextEnabledNavIndex('ArrowDown', 0, [true, true])).toBeNull();
    expect(nextEnabledNavIndex('ArrowDown', -1, disabled)).toBe(0);
    expect(nextEnabledNavIndex('ArrowUp', -1, disabled)).toBe(2);
  });

  it('menu wires arrow/Home/End/Escape/Tab and returns focus to the trigger', () => {
    const src = read('DropdownMenu.tsx');
    expect(src).toContain('nextEnabledNavIndex');
    expect(src).toContain('aria-controls={menuId}');
    expect(src).toContain('id={menuId}');
    // Escape from inside the menu closes and refocuses the trigger.
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain('triggerRef.current?.focus()');
    // Tab closes the menu instead of tabbing through every item.
    expect(src).toContain("e.key === 'Tab'");
    expect(src).toContain('tabIndex={-1}');
  });
});
