import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (token-select options): select/combobox/radio/toggle-group
// take plan `options`, but token-select — whose React `options` prop is
// required — did not register it, so plan validation rejected the choices
// and codegen always emitted options={[]}: a token picker with no tokens.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component: 'token-select', props } }, manifest);

const OPTIONS = '--atom-color-primary:Primary, --atom-space-4:Space 4';

describe('plan token-select options', () => {
  it('choices survive validation and React/HTML/Vue codegen', () => {
    const r = validate({ label: '토큰', options: OPTIONS, defaultValue: '--atom-color-primary' });
    expect(r.report.ok, JSON.stringify(r.report.errors)).toBe(true);
    const react = planToReactCode(r.plan!, manifest);
    // TokenOption is {id, name, value}, not the {value, label} choice shape.
    expect(react).toContain(
      '{ id: "--atom-color-primary", name: "Primary", value: "--atom-color-primary" }',
    );
    expect(react).toContain(
      '{ id: "--atom-space-4", name: "Space 4", value: "--atom-space-4" }',
    );
    for (const code of [planToHtmlCode(r.plan!, manifest), planToVueCode(r.plan!, manifest)]) {
      expect(code).toContain('<datalist');
      expect(code).toContain('<option value="--atom-color-primary" label="Primary"');
      expect(code).toContain('<option value="--atom-space-4" label="Space 4"');
      // The input must point at the datalist it ships with.
      const list = code.match(/ list="([^"]+)"/)?.[1];
      expect(list).toBeTruthy();
      expect(code).toContain(`<datalist id="${list}">`);
    }
  });

  it('rejects a defaultValue naming no option', () => {
    const r = validate({ options: OPTIONS, defaultValue: '--atom-color-danger' });
    expect(r.report.ok).toBe(false);
  });

  it('rejects disabled options (TokenOption has no disabled state)', () => {
    const r = validate({ options: 'disabled:--atom-color-primary:Primary' });
    expect(r.report.ok).toBe(false);
  });

  it('rejects an unregistered --atom-* token in options or defaultValue', () => {
    // A typo'd token id passed validation and generated a picker whose
    // option value is a CSS variable that does not exist: the swatch and
    // value badge are wrong and the hidden field submits the bogus id.
    // Without options the trigger shows the placeholder while still
    // submitting that invisible value.
    const inOptions = validate({
      options: '--atom-color-primray:Primary, --atom-space-4:Space 4',
      defaultValue: '--atom-color-primray',
    });
    expect(inOptions.report.ok).toBe(false);
    expect(inOptions.report.errors[0].message).toContain('--atom-color-primray');
    expect(validate({ defaultValue: '--atom-color-primray' }).report.ok).toBe(false);
    // A registered token default without options, and an external
    // (non-atom) variable, stay legal.
    expect(validate({ defaultValue: '--atom-color-primary' }).report.ok).toBe(true);
    expect(validate({ options: '--brand-primary:Brand', defaultValue: '--brand-primary' }).report.ok).toBe(true);
  });

  it('rejects malformed options', () => {
    expect(validate({ options: '--atom-color-primary:Primary,, --atom-space-4:Space 4' }).report.ok).toBe(false);
    expect(validate({ options: 42 }).report.ok).toBe(false);
  });
});
