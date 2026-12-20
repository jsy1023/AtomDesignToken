import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { fixCompositionPlan } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('plan node text/componentId aliases', () => {
  it('rejects non-string node text instead of silently dropping it', () => {
    for (const text of [123, { label: 'OK' }, ['OK'], true]) {
      const { plan, report } = validateCompositionRequest(
        { component: 'button', text }, manifest);
      expect(report.ok).toBe(false);
      expect(plan).toBeNull();
      expect(report.errors).toContainEqual(expect.objectContaining({
        path: 'root.text', code: 'invalid-text',
      }));
    }
  });

  it('rejects text together with props.children instead of dropping one', () => {
    const { report } = validateCompositionRequest(
      { component: 'button', text: '저장', props: { children: '취소' } }, manifest);
    expect(report.ok).toBe(false);
    expect(report.errors).toContainEqual(expect.objectContaining({
      path: 'root.text', code: 'conflicting-text',
    }));
  });

  it('rejects component and componentId naming different components', () => {
    const { report } = validateCompositionRequest(
      { component: 'button', componentId: 'input', props: { children: 'OK' } }, manifest);
    expect(report.ok).toBe(false);
    expect(report.errors).toContainEqual(expect.objectContaining({
      path: 'root.componentId', code: 'conflicting-component-id',
    }));
  });

  it('still accepts text alone and a matching componentId alias', () => {
    const textOnly = validateCompositionRequest(
      { component: 'button', text: '저장' }, manifest);
    expect(textOnly.report.ok).toBe(true);
    expect(textOnly.plan?.root.props?.children).toBe('저장');
    const alias = validateCompositionRequest(
      { component: 'button', componentId: 'button', props: { children: 'OK' } }, manifest);
    expect(alias.report.ok).toBe(true);
  });

  it('plan --fix reports removing invalid/conflicting alias keys', () => {
    const fixed = fixCompositionPlan(
      { component: 'button', componentId: 'input', text: 123, props: { children: 'OK' } }, manifest);
    expect(fixed.ok).toBe(true);
    expect(fixed.fixes.map((f) => f.path)).toEqual(
      expect.arrayContaining(['root.componentId', 'root.text']));
    expect(JSON.stringify(fixed.fixed)).not.toContain('componentId');
  });
});
