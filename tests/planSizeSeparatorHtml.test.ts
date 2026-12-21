import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Rating/ToggleGroup size + Separator orientation
// HTML/Vue classes): React Rating/ToggleGroup emit single-dash size
// classes (atom-rating-<size>, atom-toggle-group-<size>) and the
// shipped CSS styles .atom-rating-sm/lg and .atom-toggle-group-sm,
// but the static emitter's generic loop produced atom-rating--sm /
// atom-toggle-group--sm, which match no rule, so an explicit size was
// silently ignored in static markup. React Separator always emits
// atom-separator-<orientation>; the static default emitted a bare
// <hr class="atom-separator"> with no height/margin rule.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (component: string, props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component, props } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return result.plan!;
};

describe('plan rating/toggle-group size and separator orientation HTML/Vue classes', () => {
  it('rating size uses the shipped single-dash class', () => {
    const code = planToHtmlCode(plan('rating', { size: 'lg', label: '평점' }), manifest);
    expect(code).toContain('atom-rating-lg');
    expect(code).not.toContain('atom-rating--lg');
  });

  it('rating defaults to the md size class like React', () => {
    expect(planToHtmlCode(plan('rating', { label: '평점' }), manifest)).toContain('atom-rating-md');
  });

  it('toggle-group size uses the shipped single-dash class', () => {
    const code = planToHtmlCode(
      plan('toggle-group', { size: 'sm', label: '보기', options: 'a:목록, b:격자' }),
      manifest,
    );
    expect(code).toContain('atom-toggle-group-sm');
    expect(code).not.toContain('atom-toggle-group--sm');
  });

  it('toggle-group defaults to the md size class like React', () => {
    const code = planToHtmlCode(
      plan('toggle-group', { label: '보기', options: 'a:목록, b:격자' }),
      manifest,
    );
    expect(code).toContain('atom-toggle-group-md');
  });

  it('separator defaults to the horizontal orientation class', () => {
    const code = planToHtmlCode(plan('separator', {}), manifest);
    expect(code).toContain('atom-separator-horizontal');
  });

  it('Vue output carries the same classes', () => {
    expect(planToVueCode(plan('rating', { size: 'sm', label: '평점' }), manifest)).toContain('atom-rating-sm');
    expect(planToVueCode(plan('separator', {}), manifest)).toContain('atom-separator-horizontal');
  });
});
