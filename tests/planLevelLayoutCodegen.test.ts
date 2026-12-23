// Plan-level layout (page background/padding/gap) is validated and the
// Figma assembly wraps the root in a frame carrying it, but React/HTML/Vue
// codegen dropped it: every shipped template declares a plan layout, so
// the generated prototype silently lost its page padding and background.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(request: unknown) {
  const { plan, report } = validateCompositionRequest(request, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

const DASHBOARD_LIKE = {
  id: 'page-layout',
  name: 'Page layout',
  layout: {
    backgroundToken: '--atom-color-primary-subtle',
    gapToken: '--atom-space-4',
    paddingToken: '--atom-space-6',
  },
  root: {
    component: 'container',
    layout: { gapToken: '--atom-space-4' },
    children: [{ component: 'button', props: { variant: 'primary', children: '저장하기' } }],
  },
};

describe('plan-level layout in codegen', () => {
  it('react wraps the root with the plan background and padding tokens', () => {
    const code = planToCode(validPlan(DASHBOARD_LIKE), manifest, 'react');
    expect(code).toContain("background: 'var(--atom-color-primary-subtle)'");
    expect(code).toContain("padding: 'var(--atom-space-6)'");
    // Wrapper opens before the root component and closes after it.
    expect(code.indexOf('var(--atom-space-6)')).toBeLessThan(code.indexOf('<Container'));
  });

  it('html and vue wrap the root with the plan background and padding tokens', () => {
    for (const format of ['html', 'vue'] as const) {
      const code = planToCode(validPlan(DASHBOARD_LIKE), manifest, format);
      expect(code).toContain('background: var(--atom-color-primary-subtle)');
      expect(code).toContain('padding: var(--atom-space-6)');
      expect(code.indexOf('var(--atom-space-6)')).toBeLessThan(
        code.indexOf('data-atom-component="container"'),
      );
    }
  });

  it('a plan without plan-level layout gains no wrapper', () => {
    const { layout: _layout, ...noLayout } = DASHBOARD_LIKE;
    const code = planToCode(validPlan(noLayout), manifest, 'react');
    expect(code).not.toContain('--atom-space-6');
    expect(code).not.toContain('<div');
  });
});
