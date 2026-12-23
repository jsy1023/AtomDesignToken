import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Silent wrong result (prototype assembly): autoComplete was a free
// string, so a typo like "emial" passed validation and reached the
// generated screen verbatim. Browsers ignore unknown autofill tokens,
// so the designer's declared autofill (email, one-time-code, address)
// silently never happens while the plan reports success. Only WHATWG
// autofill tokens — with their section/shipping/billing/contact-type
// modifiers — may pass; "on"/"off" stay valid.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (root: unknown) => validateCompositionRequest({ root }, manifest);
const field = (autoComplete: unknown, component = 'input') => ({
  component,
  props: { label: '이메일', name: 'email', autoComplete },
});

describe('plan validation rejects unknown autoComplete tokens', () => {
  it('a typo token fails with a did-you-mean suggestion', () => {
    const { plan, report } = validate(field('emial'));
    expect(plan).toBeNull();
    const error = report.errors.find((e) => e.path.endsWith('.autoComplete'));
    expect(error?.code).toBe('invalid-prop-value');
    expect(error?.suggestion).toContain('"email"');
  });

  it('free text and empty values fail', () => {
    for (const value of ['my email', '', '   ', 'section-', 'shipping', 'mobile', 'email webauthn extra']) {
      const { report } = validate(field(value));
      expect(report.ok, JSON.stringify(value)).toBe(false);
      expect(report.errors.some((e) => e.path.endsWith('.autoComplete')), JSON.stringify(value)).toBe(true);
    }
  });

  it('a contact-type modifier on a non-contact field fails', () => {
    const { report } = validate(field('home street-address'));
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.path.endsWith('.autoComplete'))).toBe(true);
  });

  it('the same rule covers textarea, combobox and date-picker', () => {
    for (const component of ['textarea', 'combobox', 'date-picker']) {
      const { report } = validate(field('adress', component));
      expect(report.ok, component).toBe(false);
      expect(report.errors.some((e) => e.path.endsWith('.autoComplete')), component).toBe(true);
    }
  });

  it('real autofill tokens and modifier forms pass', () => {
    for (const value of [
      'off', 'on', 'email', 'username', 'current-password', 'new-password',
      'one-time-code', 'name', 'given-name', 'street-address', 'postal-code',
      'country-name', 'cc-number', 'bday', 'tel-national',
      'section-blue shipping street-address',
      'billing cc-number',
      'mobile tel-national',
      'work email',
      'username webauthn',
      'EMAIL',
    ]) {
      const { report } = validate(field(value));
      expect(report.ok, `${value}: ${JSON.stringify(report.errors)}`).toBe(true);
    }
  });
});
