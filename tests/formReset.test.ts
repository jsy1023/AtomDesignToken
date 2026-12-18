import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import { subscribeFormReset } from '../components/ui/formReset';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';

// Pattern audit (form reset): uncontrolled custom controls keep their
// value in React state, so a form reset (초기화 button) restored native
// inputs but left Switch/Select/Rating/... showing — and submitting via
// their hidden input — the changed value. Native uncontrolled fields
// return to their default on reset; these must too. Controlled fields
// stay parent-owned, matching native controlled inputs.
const RESET_COMPONENTS = [
  'Switch', 'Select', 'Combobox', 'TokenSelect',
  'Rating', 'ToggleGroup', 'Radio', 'Slider',
];

describe('form reset restores uncontrolled custom controls', () => {
  it('subscribeFormReset listens on the enclosing form and unsubscribes', () => {
    const listeners = new Map<string, () => void>();
    const form = {
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    const element = { closest: (sel: string) => (sel === 'form' ? form : null) };
    const reset = vi.fn();
    const unsubscribe = subscribeFormReset(element as never, reset);
    listeners.get('reset')?.();
    expect(reset).toHaveBeenCalledTimes(1);
    unsubscribe();
    expect(listeners.has('reset')).toBe(false);
  });

  it('subscribeFormReset is a no-op outside a form', () => {
    const element = { closest: () => null };
    expect(() => subscribeFormReset(element as never, () => {})()).not.toThrow();
    expect(() => subscribeFormReset(null, () => {})()).not.toThrow();
  });

  it('every stateful form control wires useFormReset', () => {
    for (const name of RESET_COMPONENTS) {
      const source = readFileSync(
        path.join(__dirname, '..', 'components', 'ui', `${name}.tsx`), 'utf8',
      );
      expect(source, name).toContain("from './formReset'");
      expect(source, name).toContain('useFormReset(');
    }
  });

  it('formReset ships as a support module on CLI add', () => {
    expect(SUPPORT_MODULES).toContain('formReset.ts');
  });

  it('Rating/ToggleGroup message ids use an unconditional useId', () => {
    // A conditional useId changes the hook count when an error appears
    // after validation and React unmounts the form (same bug fixed for
    // Input/Textarea/Tabs earlier).
    for (const name of ['Rating', 'ToggleGroup']) {
      const source = readFileSync(
        path.join(__dirname, '..', 'components', 'ui', `${name}.tsx`), 'utf8',
      );
      expect(source, name).not.toMatch(/\?\s*`[^`]*\$\{useId\(\)/);
    }
  });
});
