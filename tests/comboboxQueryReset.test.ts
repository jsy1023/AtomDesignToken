import { describe, it, expect } from 'vitest';
import { readTextFileSync } from './helpers/readText';
import path from 'node:path';
import { comboboxDisplayValue } from '../components/ui/Combobox';

const src = readTextFileSync(path.join(process.cwd(), 'components/ui/Combobox.tsx'));

describe('Combobox abandoned query', () => {
  it('closed input shows the selected label, never the half-typed query', () => {
    expect(comboboxDisplayValue(true, '서', '서울')).toBe('서');
    expect(comboboxDisplayValue(false, '서', '서울')).toBe('서울');
    // Nothing selected: the abandoned text must not pose as a value.
    expect(comboboxDisplayValue(false, '서', undefined)).toBe('');
  });

  it('every close path discards the query through one closeList', () => {
    // Only pick used to clear the query; blur/Escape/Tab left it behind, so
    // reopening showed a list filtered by abandoned text.
    expect(src).toContain("const closeList = () => { cancelScheduledClose(); setOpen(false); setQuery(''); setActive(-1); };");
    expect(src).toContain("else if (e.key === 'Escape') closeList();");
    expect(src).toContain("else if (e.key === 'Tab') closeList();");
    expect(src).toContain('closeTimer.current = setTimeout(closeList, 120);');
    // No bare close that skips the reset.
    expect(src.match(/setOpen\(false\)/g)).toHaveLength(1);
  });

  it('refocusing within the blur grace period cancels the pending close', () => {
    // Blur schedules a close 120ms out; without cancellation it fired after
    // a quick refocus and shut the list the user had just reopened.
    expect(src).toMatch(/const openList = \(list: ComboboxOption\[\] = filtered\) => \{\n(?:.*\n)*?\s*cancelScheduledClose\(\);\n\s*setOpen\(true\);/);
    expect(src).toContain('useEffect(() => cancelScheduledClose, []);');
  });
});
