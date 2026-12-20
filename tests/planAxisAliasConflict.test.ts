import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { fixCompositionPlan } from '../lib/services/planFix';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('plan design-axis alias conflicts', () => {
  it('rejects type and componentType naming different types', () => {
    const { plan, report } = validateCompositionRequest(
      { component: 'button', text: 'OK', props: { type: 'outline', componentType: 'ghost' } }, manifest);
    expect(report.ok).toBe(false);
    expect(plan).toBeNull();
    expect(report.errors).toContainEqual(expect.objectContaining({
      path: 'root.props.type', code: 'conflicting-type',
    }));
  });

  it('rejects variant and variable naming different variants', () => {
    const { plan, report } = validateCompositionRequest(
      { component: 'button', text: 'OK', props: { variant: 'primary', variable: 'secondary' } }, manifest);
    expect(report.ok).toBe(false);
    expect(plan).toBeNull();
    expect(report.errors).toContainEqual(expect.objectContaining({
      path: 'root.props.variable', code: 'conflicting-variant',
    }));
  });

  it('still accepts a single axis spelling and matching aliases', () => {
    const single = validateCompositionRequest(
      { component: 'button', text: 'OK', props: { type: 'outline', variant: 'primary' } }, manifest);
    expect(single.report.ok).toBe(true);
    const matching = validateCompositionRequest(
      { component: 'button', text: 'OK', props: { type: 'outline', componentType: 'outline', variant: 'primary', variable: 'primary' } }, manifest);
    expect(matching.report.ok).toBe(true);
    // The duplicate alias is normalized away so codegens cannot disagree.
    expect(matching.plan?.root.props).not.toHaveProperty('type');
    expect(matching.plan?.root.props).not.toHaveProperty('variable');
    expect(planToReactCode(matching.plan!, manifest)).toContain('componentType="outline"');
    expect(planToHtmlCode(matching.plan!, manifest)).not.toContain('atom-button--primary atom-button--primary');
  });

  it('plan --fix reports removing the conflicting alias keys', () => {
    const fixed = fixCompositionPlan(
      { component: 'button', text: 'OK', props: { type: 'outline', componentType: 'ghost', variant: 'primary', variable: 'secondary' } }, manifest);
    expect(fixed.ok).toBe(true);
    expect(fixed.fixes.map((f) => f.path)).toEqual(
      expect.arrayContaining(['root.props.type', 'root.props.variable']));
    expect(JSON.stringify(fixed.fixed)).not.toContain('"type"');
    expect(JSON.stringify(fixed.fixed)).not.toContain('"variable"');
  });
});
