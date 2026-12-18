import { readTextFileSync } from './helpers/readText';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Switch } from '../components/ui/Switch';
import { Slider } from '../components/ui/Slider';
import { DatePicker } from '../components/ui/DatePicker';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';

// Pattern audit (form control refs): Input/Textarea/Checkbox/NativeSelect
// forward a ref to their focusable element, so a form can focus the first
// invalid field after validation. The other nine value-holding controls
// were plain function components: a ref passed to them was silently
// dropped (React 18 warns, React 19 ignores), so "focus the first error"
// stopped at exactly the custom controls that need it most. Each control
// now forwards its ref to the element that takes keyboard focus: the
// trigger/input for single controls, the tabbable item for radiogroups.
const CONTROLS: Array<[string, unknown, string, RegExp]> = [
  ['Select', Select, 'Select.tsx', /<button[^>]*\n?\s*ref=\{ref\}|ref=\{ref\}[\s\S]{0,80}atom-select-trigger/],
  ['Combobox', Combobox, 'Combobox.tsx', /<input ref=\{ref\}/],
  ['TokenSelect', TokenSelect, 'TokenSelect.tsx', /<div\n\s*ref=\{setTriggerRef\}\n\s*id=\{id\}\n\s*role="combobox"/],
  ['Switch', Switch, 'Switch.tsx', /ref=\{mergeButtonRef\}/],
  ['Slider', Slider, 'Slider.tsx', /<input\n\s*ref=\{ref\}\n\s*type="range"/],
  ['DatePicker', DatePicker, 'DatePicker.tsx', /<input ref=\{setRef\} type="date"/],
  ['RadioGroup', RadioGroup, 'Radio.tsx', /ref=\{i === tabbable \? ref : undefined\}/],
  ['Rating', Rating, 'Rating.tsx', /ref=\{i === tabbable \? ref : undefined\}/],
  ['ToggleGroup', ToggleGroup, 'ToggleGroup.tsx', /ref=\{i === tabbable \? ref : undefined\}/],
];

describe('form controls forward refs to their focusable element', () => {
  for (const [name, component, file, wiring] of CONTROLS) {
    it(`${name} is a forwardRef component wired to its focusable element`, () => {
      expect(
        (component as { $$typeof?: symbol }).$$typeof,
        `${name} must accept a ref (forwardRef), not drop it`,
      ).toBe(Symbol.for('react.forward_ref'));
      const src = readTextFileSync(path.join(__dirname, '..', 'components', 'ui', file));
      expect(src, `${name} ref must reach the focusable element`).toMatch(wiring);
      expect(src).toContain(`${name}.displayName = '${name}'`);
    });
  }
});
