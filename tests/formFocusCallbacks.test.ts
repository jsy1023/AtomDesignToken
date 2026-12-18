import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import { fieldFocusHandlers } from '../components/ui/fieldFocus';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';

// Pattern audit (form focus callbacks): Input/Textarea/Checkbox expose
// native onFocus/onBlur, so a form can validate when a field loses focus
// (touched). The custom controls had neither prop, so the same form could
// not run blur validation on a Select/Switch/Rating/... field at all.
// Group controls must fire onBlur only when focus leaves the whole
// control — arrowing between radio options is not leaving the field.
const FOCUS_COMPONENTS = [
  'Select', 'Combobox', 'Switch', 'Radio', 'Rating',
  'ToggleGroup', 'Slider', 'TokenSelect', 'DatePicker',
];

describe('custom form controls expose onFocus/onBlur', () => {
  it('handlers fire only when focus enters/leaves the whole control', () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const handlers = fieldFocusHandlers(onFocus, onBlur);
    const inside = {} as Node;
    const root = { contains: (node: Node | null) => node === inside };

    // Entering from outside, then moving within the group.
    handlers.onFocus({ currentTarget: root, relatedTarget: null } as never);
    handlers.onFocus({ currentTarget: root, relatedTarget: inside } as never);
    expect(onFocus).toHaveBeenCalledTimes(1);

    // Moving within the group, then leaving it.
    handlers.onBlur({ currentTarget: root, relatedTarget: inside } as never);
    handlers.onBlur({ currentTarget: root, relatedTarget: null } as never);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('handlers are safe without callbacks', () => {
    const handlers = fieldFocusHandlers(undefined, undefined);
    const event = {
      currentTarget: { contains: () => false },
      relatedTarget: null,
    } as never;
    expect(() => handlers.onFocus(event)).not.toThrow();
    expect(() => handlers.onBlur(event)).not.toThrow();
  });

  it('every custom form control wires the shared handlers', () => {
    for (const name of FOCUS_COMPONENTS) {
      const source = readFileSync(
        path.join(__dirname, '..', 'components', 'ui', `${name}.tsx`), 'utf8',
      );
      expect(source, name).toContain("from './fieldFocus'");
      expect(source, name).toContain('fieldFocusHandlers(onFocus, onBlur)');
      expect(source, name).toMatch(/onBlur\?: \(\) => void/);
      expect(source, name).toMatch(/onFocus\?: \(\) => void/);
    }
  });

  it('fieldFocus ships as a support module on CLI add', () => {
    expect(SUPPORT_MODULES).toContain('fieldFocus.ts');
  });
});
