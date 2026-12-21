import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Sidebar type HTML/Vue class): React Sidebar emits
// atom-sidebar--type-<componentType> and the shipped CSS styles
// .atom-sidebar--type-dark-side / --type-dark-sidebar (dark surface,
// text and active-item paint), but the static emitter's generic loop
// produced atom-sidebar--dark-side, which matches no rule, so a dark
// sidebar plan rendered as a plain light sidebar in static markup.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component: 'sidebar', props } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return result.plan!;
};

describe('plan sidebar type HTML/Vue class', () => {
  it('dark-side type uses the shipped --type- class', () => {
    const code = planToHtmlCode(plan({ componentType: 'dark-side' }), manifest);
    expect(code).toContain('atom-sidebar--type-dark-side');
    expect(code).not.toContain('atom-sidebar--dark-side');
  });

  it('dark-sidebar type uses the shipped --type- class', () => {
    const code = planToHtmlCode(plan({ type: 'dark-sidebar' }), manifest);
    expect(code).toContain('atom-sidebar--type-dark-sidebar');
    expect(code).not.toContain('atom-sidebar--dark-sidebar');
  });

  it('no type keeps the plain default sidebar classes', () => {
    const code = planToHtmlCode(plan({}), manifest);
    expect(code).toContain('atom-sidebar--default');
    expect(code).not.toContain('atom-sidebar--type-');
  });

  it('Vue output carries the same class', () => {
    expect(planToVueCode(plan({ componentType: 'dark-side' }), manifest))
      .toContain('atom-sidebar--type-dark-side');
  });
});
