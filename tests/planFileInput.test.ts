import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan file input): Input spreads native attributes, so a
// hand-written type="file" works — but 'file' was missing from the plan
// inputType enum and accept/multiple were unregistered, so a plan could
// not express an upload field at all (policy-file upload, attachment,
// avatar image). The native file button also rendered unstyled inside
// the themed field.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component: 'input', props } }, manifest);

describe('plan file input', () => {
  it('a file input keeps accept/multiple in both codegens', () => {
    const { plan, report } = validate({
      label: '정책 파일', name: 'policy', inputType: 'file',
      accept: '.json,application/json', multiple: true, required: true,
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('type="file"');
    expect(react).toContain('accept=".json,application/json"');
    expect(react).toContain('multiple={true}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('type="file"');
    expect(html).toContain('accept=".json,application/json"');
    expect(html).toContain('multiple');
  });

  it('rejects accept/multiple on a non-file input and malformed accept', () => {
    expect(validate({ inputType: 'text', accept: '.json' }).report.ok).toBe(false);
    expect(validate({ inputType: 'text', multiple: true }).report.ok).toBe(false);
    expect(validate({ inputType: 'file', accept: 'json 파일' }).report.ok).toBe(false);
    expect(validate({ inputType: 'file', accept: 'image/*,.png' }).report.ok).toBe(true);
    expect(validate({ inputType: 'file', multiple: 'yes' }).report.ok).toBe(false);
  });

  it('rejects a preset value on a file input (browsers forbid it)', () => {
    expect(validate({ inputType: 'file', defaultValue: 'policy.json' }).report.ok).toBe(false);
  });

  it('the file-selector button is themed, not the native OS button', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'css/base/forms.css'), 'utf-8');
    expect(css).toContain('.atom-input[type="file"]::file-selector-button');
    expect(css).toMatch(/::file-selector-button \{[^}]*background: var\(--atom-/);
    expect(css).toMatch(/::file-selector-button \{[^}]*cursor: pointer/);
  });
});
