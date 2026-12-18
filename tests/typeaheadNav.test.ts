import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { typeaheadIndex, typeaheadQuery } from '../components/ui/keyboardNav';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): the custom menu (DropdownMenu), listbox
 * (Select) and tree (Tree) support arrows/Home/End but not typeahead —
 * typing the first letter(s) of an item, which native <select> and the
 * APG menu/listbox/tree patterns provide. In a long option list a keyboard
 * user had to arrow through every entry to reach one near the end.
 * Criterion 1 (keyboard user effectively blocked in long lists) + 5
 * (APG pattern incomplete). Combobox/CommandPalette already filter by
 * typing, so they are not part of this pattern.
 */
describe('typeahead navigation for menu/listbox/tree', () => {
  const labels = ['Apple', 'Apricot', 'Banana', 'Cherry', 'Avocado'];
  const none = labels.map(() => false);

  it('jumps to the next enabled label starting with the typed letter', () => {
    expect(typeaheadIndex(labels, none, -1, 'b')).toBe(2);
    expect(typeaheadIndex(labels, none, 2, 'a')).toBe(4); // wraps past end
    expect(typeaheadIndex(labels, none, 0, 'A')).toBe(1); // case-insensitive, after current
    expect(typeaheadIndex(labels, none, 0, 'z')).toBeNull();
  });

  it('skips disabled entries', () => {
    const disabled = [false, true, false, false, false];
    expect(typeaheadIndex(labels, disabled, 0, 'a')).toBe(4);
  });

  it('multi-character queries refine from the current entry', () => {
    // Typing "ap" while on Apple stays in the Ap* group instead of
    // jumping to the next A* entry (Avocado).
    expect(typeaheadIndex(labels, none, 0, 'ap')).toBe(0);
    expect(typeaheadIndex(labels, none, 2, 'apr')).toBe(1);
  });

  it('buffers fast keystrokes and resets after a pause', () => {
    const first = typeaheadQuery(null, 'a', 1000);
    expect(first?.query).toBe('a');
    const second = typeaheadQuery(first!.state, 'p', 1200);
    expect(second?.query).toBe('ap');
    const afterPause = typeaheadQuery(second!.state, 'b', 5000);
    expect(afterPause?.query).toBe('b');
  });

  it('repeated same letter cycles instead of building "aaa"', () => {
    const first = typeaheadQuery(null, 'a', 1000);
    const second = typeaheadQuery(first!.state, 'a', 1100);
    const third = typeaheadQuery(second!.state, 'a', 1200);
    expect(second?.query).toBe('a');
    expect(third?.query).toBe('a');
  });

  it('ignores space and non-printable keys (they activate/navigate)', () => {
    expect(typeaheadQuery(null, ' ', 1000)).toBeNull();
    expect(typeaheadQuery(null, 'ArrowDown', 1000)).toBeNull();
    expect(typeaheadQuery(null, 'Enter', 1000)).toBeNull();
  });

  it('is wired into DropdownMenu, Select and Tree', () => {
    for (const file of ['DropdownMenu', 'Select', 'Tree']) {
      const src = read(`components/ui/${file}.tsx`);
      expect(src, file).toContain('typeaheadQuery');
      expect(src, file).toContain('typeaheadIndex');
    }
  });
});
