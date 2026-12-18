// Plan id handling in codegen: the id is free-form text from the plan
// (validation accepts any non-empty string), so a date-like id must not
// produce an invalid component name and a crafted id must not break out
// of the generated-file header comment into code/markup.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(id: string) {
  const { plan, report } = validateCompositionRequest(
    { id, name: 'Demo', root: { component: 'button', props: { children: '확인' } } },
    manifest,
  );
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan id in generated code', () => {
  it('keeps the normal id header and component name unchanged', () => {
    const code = planToReactCode(validPlan('login-demo'), manifest);
    expect(code.split('\n')[0]).toContain('from plan "login-demo"');
    expect(code).toContain('export function LoginDemo()');
  });

  it('prefixes a digit-leading id so the component name is a valid identifier', () => {
    const code = planToReactCode(validPlan('2026-login'), manifest);
    expect(code).not.toContain('export function 2026Login');
    expect(code).toMatch(/export function [A-Za-z_$][A-Za-z0-9_$]*2026Login\(\)/);
  });

  it('does not let a newline in the id inject lines into the React file', () => {
    const code = planToReactCode(validPlan('demo"\nconst injected = 1;//'), manifest);
    expect(code).not.toContain('\nconst injected');
    expect(code.split('\n')[0]).toContain('from plan ');
    expect(code.split('\n')[1]).toContain('Only registered components');
  });

  it('does not let --> in the id break out of the HTML/Vue header comment', () => {
    const plan = validPlan('demo --><script>alert(1)</script><!--');
    for (const code of [planToHtmlCode(plan, manifest), planToVueCode(plan, manifest)]) {
      expect(code).not.toContain('<script>');
      expect(code.split('\n')[0].match(/-->/g)).toHaveLength(1);
      expect(code.split('\n')[0].endsWith('-->')).toBe(true);
    }
  });
});
