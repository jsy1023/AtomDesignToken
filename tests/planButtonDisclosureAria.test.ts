import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (Button disclosure aria): a Button used as a disclosure /
// menu / toggle trigger needs aria-expanded + aria-controls (which panel
// it opens), aria-haspopup, aria-pressed (toggle), and aria-current (nav
// CTA for the current page). React Button spreads native button attrs so
// all five work there, but a composition plan setting them was rejected
// as unknown props, so generated screens lost the trigger semantics.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('plan Button disclosure aria props', () => {
  it('validates and every codegen keeps them', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'button',
          props: {
            children: '필터',
            'aria-expanded': false,
            'aria-controls': 'filter-panel',
            'aria-haspopup': 'dialog',
            'aria-pressed': true,
          },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('aria-expanded={false}');
    expect(react).toContain('aria-controls="filter-panel"');
    expect(react).toContain('aria-haspopup="dialog"');
    expect(react).toContain('aria-pressed={true}');
    for (const code of [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)]) {
      expect(code).toContain('aria-expanded="false"');
      expect(code).toContain('aria-controls="filter-panel"');
      expect(code).toContain('aria-haspopup="dialog"');
      expect(code).toContain('aria-pressed="true"');
    }
  });

  it('keeps aria-current on a link CTA', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'button',
          props: { children: '홈', href: '/', 'aria-current': 'page' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('aria-current="page"');
    expect(planToHtmlCode(plan!, manifest)).toContain('aria-current="page"');
  });

  it('rejects mistyped values', () => {
    const badProps: Record<string, unknown>[] = [
      { 'aria-expanded': 'false' },
      { 'aria-pressed': 'true' },
      { 'aria-controls': 42 },
      { 'aria-controls': '' },
      { 'aria-haspopup': 'banana' },
      { 'aria-current': 'banana' },
    ];
    for (const props of badProps) {
      const bad = validateCompositionRequest(
        { root: { component: 'button', props: { children: '필터', ...props } } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
