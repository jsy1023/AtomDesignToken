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

  // Select/Combobox/CommandPalette move through the open list with
  // Arrow/Home/End and announce the active option; TokenSelect only
  // picked the first filtered match, so the second token was unreachable
  // by keyboard unless a query made it first.
  it('search input moves the active option with Arrow/Home/End', () => {
    expect(src).toContain('nextNavIndex');
    expect(src).toMatch(/ArrowDown[\s\S]*ArrowUp[\s\S]*Home[\s\S]*End/);
  });

  it('Enter picks the active option, not always the first match', () => {
    expect(src).toContain('pick(filteredOptions[activeIndex])');
    expect(src).not.toContain('pick(filteredOptions[0])');
  });

  it('active option is announced via aria-activedescendant and has an id', () => {
    expect(src).toContain('aria-activedescendant');
    expect(src).toContain('id={optionId(index)}');
  });

  it('picking returns focus to the trigger instead of dropping it on body', () => {
    const pickBody = src.slice(src.indexOf('const pick ='), src.indexOf('const containerRef'));
    expect(pickBody).toContain('triggerRef.current?.focus()');
  });

  it('visible label is linked to the combobox trigger like Select', () => {
    // htmlFor pointed at a div, so the label neither focused nor named it.
    expect(src).toContain('aria-labelledby={label && !ariaLabel ? labelId : ariaLabelledBy}');
    expect(src).not.toContain('<label\n          htmlFor={id}');
  });
});
