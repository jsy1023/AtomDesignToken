import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/TokenSelect.tsx'), 'utf-8');

describe('TokenSelect keyboard pattern', () => {
  it('closed trigger opens with Enter/Space/Arrow keys, not only mouse click', () => {
    // Select/Combobox triggers open from the keyboard; TokenSelect's div
    // combobox only toggled on click, so keyboard users could not open it.
    expect(src).toContain('onKeyDown={handleTriggerKeyDown}');
    expect(src).toContain("e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp'");
  });

  it('Enter picks the first match only from the search input, not from chips', () => {
    // The container-level Enter handler fired for every focusable child,
    // so pressing Enter on a family chip silently picked the first token.
    expect(src).not.toContain("e.key === 'Enter' && isOpen && filteredOptions.length > 0");
    expect(src).toContain('onKeyDown={handleSearchKeyDown}');
  });

  it('family chips and clear-search activate with Enter/Space', () => {
    expect(src).toContain('activateOnKey');
    expect(src.match(/onKeyDown=\{activateOnKey\(/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('Escape closes and returns focus to the trigger', () => {
    expect(src).toContain('triggerRef.current?.focus()');
  });

  it('visible label is linked to the combobox trigger like Select', () => {
    // htmlFor pointed at a div, so the label neither focused nor named it.
    expect(src).toContain('aria-labelledby={label && !ariaLabel ? labelId : ariaLabelledBy}');
    expect(src).not.toContain('<label\n          htmlFor={id}');
  });
});
