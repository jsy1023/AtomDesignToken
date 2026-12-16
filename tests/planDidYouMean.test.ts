import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { nearestName, validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
const req = (root: unknown) => ({ id: 'x', name: 'x', root });

describe('plan did-you-mean suggestions', () => {
  it('nearestName finds typos and rejects far names', () => {
    expect(nearestName('buton', ['button', 'badge'])).toBe('button');
    expect(nearestName('primar', ['primary', 'secondary'])).toBe('primary');
    expect(nearestName('fancy-hero', ['button', 'badge'])).toBeNull();
  });
  it('suggests nearest component, variant, prop and token', () => {
    const typo = validateCompositionRequest(req({ component: 'contaner' }), manifest).report;
    const { report } = validateCompositionRequest(req({
      component: 'container',
      children: [{ component: 'button', props: { varient: 'primar', variant: 'primar' }, tokenRefs: ['--atom-color-primar'] }],
    }), manifest);
    report.errors.unshift(...typo.errors);
    const suggestions = report.errors.map((e) => e.suggestion);
    expect(suggestions).toContain('did you mean "container"?');
    expect(suggestions).toContain('did you mean "variant"?');
    expect(suggestions).toContain('did you mean "primary"?');
    expect(suggestions).toContain('did you mean "--atom-color-primary"?');
  });
  it('far unknown component keeps the registered-ids suggestion', () => {
    const { report } = validateCompositionRequest(req({ component: 'fancy-hero' }), manifest);
    expect(report.errors[0].suggestion).toContain('registered ids include');
  });
});
