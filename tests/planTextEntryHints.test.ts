import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan text-entry hints): Input/Textarea spread native
// attributes, so spellCheck/autoCapitalize/autoCorrect work hand-written,
// and a textarea accepts autoComplete like an input — but none were
// registered in the manifest, so a plan rejected them as unknown props.
// A generated username/OTP/code field then got mobile autocapitalization
// and autocorrect rewriting the value, and an address textarea could not
// declare autoComplete="street-address": the generated screen silently
// lost the hint.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan text-entry hints', () => {
  it('a username input keeps spellCheck/autoCapitalize/autoCorrect in both codegens', () => {
    const { plan, report } = validate('input', {
      label: '아이디', name: 'username', autoComplete: 'username',
      spellCheck: false, autoCapitalize: 'none', autoCorrect: 'off',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('spellCheck={false}');
    expect(react).toContain('autoCapitalize="none"');
    expect(react).toContain('autoCorrect="off"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('spellcheck="false"');
    expect(html).toContain('autocapitalize="none"');
    expect(html).toContain('autocorrect="off"');
  });

  it('an address textarea keeps autoComplete and text-entry hints in both codegens', () => {
    const { plan, report } = validate('textarea', {
      label: '주소', name: 'address', autoComplete: 'street-address',
      spellCheck: false, autoCapitalize: 'words', autoCorrect: 'off',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('autoComplete="street-address"');
    expect(react).toContain('spellCheck={false}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('autocomplete="street-address"');
    expect(html).toContain('spellcheck="false"');
    expect(html).toContain('autocapitalize="words"');
    expect(html).toContain('autocorrect="off"');
  });

  it('rejects unknown autoCapitalize / autoCorrect values and non-boolean spellCheck', () => {
    expect(validate('input', { autoCapitalize: 'first' }).report.ok).toBe(false);
    expect(validate('textarea', { autoCapitalize: 'first' }).report.ok).toBe(false);
    expect(validate('input', { autoCorrect: 'no' }).report.ok).toBe(false);
    expect(validate('input', { spellCheck: 'false' }).report.ok).toBe(false);
    expect(validate('textarea', { spellCheck: 'false' }).report.ok).toBe(false);
  });
});
