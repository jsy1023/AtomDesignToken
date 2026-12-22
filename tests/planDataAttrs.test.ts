import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan data-* hooks): every React component forwards
// data-* attributes (DataAttrs / native spread), so data-testid and
// analytics hooks work in hand-written code — but a composition plan
// setting data-testid was rejected as an unknown prop, so a generated
// screen could not carry the test/analytics hooks the team queries by.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('plan data-* props', () => {
  it('validates and every codegen keeps data-* hooks', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'button',
          props: { children: '저장', 'data-testid': 'save-button', 'data-analytics': 'checkout', 'data-count': 3 },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    const html = planToHtmlCode(plan!, manifest);
    const vue = planToVueCode(plan!, manifest);
    for (const code of [react, html, vue]) {
      expect(code).toContain('data-testid="save-button"');
      expect(code).toContain('data-analytics="checkout"');
      expect(code).toContain('data-count');
    }
    // The emitter's own marker appears exactly once.
    expect(html.match(/data-atom-component=/g)).toHaveLength(1);
  });

  it('rejects malformed and reserved data-* names', () => {
    for (const props of [
      { 'data-': 'x' },
      { 'data-TestId': 'x' },
      { 'data-atom-component': 'button' },
      { 'data-testid': { nested: true } },
    ]) {
      const bad = validateCompositionRequest(
        { root: { component: 'button', props } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
