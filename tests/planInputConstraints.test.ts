import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan input constraints): Input/Textarea spread native
// attributes, so minLength/pattern/inputMode/enterKeyHint and numeric
// min/max/step work when hand-written — but none were registered in the
// manifest, so a plan rejected them as unknown props. A generated OTP
// field could not ask for the numeric keypad, a password field could not
// state its minimum length or pattern, and a quantity field could not
// bound its range: the generated screen silently lost the constraint.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan input constraints', () => {
  it('an OTP/password input keeps minLength, pattern, inputMode, enterKeyHint in both codegens', () => {
    const { plan, report } = validate('input', {
      label: '인증번호', name: 'otp', inputMode: 'numeric', enterKeyHint: 'done',
      minLength: 6, maxLength: 6, pattern: '[0-9]{6}',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('inputMode="numeric"');
    expect(react).toContain('enterKeyHint="done"');
    expect(react).toContain('minLength={6}');
    expect(react).toContain('pattern="[0-9]{6}"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('inputmode="numeric"');
    expect(html).toContain('enterkeyhint="done"');
    expect(html).toContain('minlength="6"');
    expect(html).toContain('pattern="[0-9]{6}"');
  });

  it('a numeric input keeps min/max/step in both codegens', () => {
    const { plan, report } = validate('input', {
      label: '수량', name: 'qty', inputType: 'number', min: 1, max: 10, step: 1,
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('min={1}');
    expect(react).toContain('max={10}');
    expect(react).toContain('step={1}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('min="1"');
    expect(html).toContain('max="10"');
    expect(html).toContain('step="1"');
  });

  it('a textarea keeps minLength and enterKeyHint in both codegens', () => {
    const { plan, report } = validate('textarea', {
      label: '소개', name: 'bio', minLength: 10, maxLength: 200, enterKeyHint: 'enter',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('minLength={10}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('minlength="10"');
    expect(html).toContain('enterkeyhint="enter"');
  });

  it('rejects unknown inputMode / enterKeyHint values', () => {
    expect(validate('input', { inputMode: 'digits' }).report.ok).toBe(false);
    expect(validate('input', { enterKeyHint: 'submit' }).report.ok).toBe(false);
  });

  it('rejects a pattern that is not a valid regular expression', () => {
    expect(validate('input', { pattern: '[0-9' }).report.ok).toBe(false);
    expect(validate('input', { pattern: 42 }).report.ok).toBe(false);
  });

  it('rejects constraints the declared inputType makes browsers ignore', () => {
    // pattern/minLength/maxLength only apply to text-like types and
    // numeric min/max only to number: a guest count declaring
    // pattern/maxLength (or a name declaring min/max) validated clean
    // and the generated screen enforced neither constraint.
    for (const props of [
      { inputType: 'number', pattern: '[1-4]' },
      { inputType: 'number', maxLength: 1 },
      { inputType: 'date', minLength: 10 },
      { inputType: 'file', pattern: '.+\\.json' },
      { min: 2 },
      { inputType: 'text', max: 10 },
      { inputType: 'date', min: 2026 },
      { inputType: 'email', step: 1 },
    ]) {
      expect(validate('input', props).report.ok, JSON.stringify(props)).toBe(false);
    }
    // The applicable spellings stay valid, including step on the
    // date/time types where browsers do apply it.
    for (const props of [
      { inputType: 'tel', pattern: '[0-9\\-]+', maxLength: 13 },
      { inputType: 'number', min: 1, max: 4, step: 1 },
      { inputType: 'time', step: 900 },
    ]) {
      const { report } = validate('input', props);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    }
  });

  it('rejects incoherent ranges instead of generating a clamped screen', () => {
    expect(validate('input', { minLength: 10, maxLength: 6 }).report.ok).toBe(false);
    expect(validate('textarea', { minLength: 10, maxLength: 6 }).report.ok).toBe(false);
    expect(validate('input', { inputType: 'number', min: 10, max: 1 }).report.ok).toBe(false);
    expect(validate('input', { inputType: 'number', step: 0 }).report.ok).toBe(false);
    expect(validate('input', { minLength: '여섯' }).report.ok).toBe(false);
  });
});
