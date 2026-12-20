import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19): the React tone vocabulary is wider than the
 * manifest (studio variables), so plan validation rejected real variant
 * values — Alert variant="neutral" (its neutral tone), Badge
 * variant="primary"/"neutral" (neutral is even the Badge default),
 * Chart variant="secondary"/"warning", and Progress variant="warning"
 * (criteria 1, 2, 3). HTML codegen already knew the Progress warning
 * fill, but no valid plan could reach it, and React codegen dropped
 * Progress warning from its allowlist. Registering the missing studio
 * variables makes the manifest, plan validation, Figma variant sets and
 * both codegens agree with the components.
 */
const CASES: Array<{ component: string; variant: string; props?: Record<string, unknown> }> = [
  { component: 'alert', variant: 'neutral', props: { title: '안내' } },
  { component: 'badge', variant: 'primary', props: { children: '신규' } },
  { component: 'badge', variant: 'neutral', props: { children: '기본' } },
  { component: 'chart', variant: 'secondary', props: { data: '1월:3, 2월:5' } },
  { component: 'chart', variant: 'warning', props: { data: '1월:3, 2월:5' } },
  { component: 'progress', variant: 'warning', props: { value: 40 } },
];

function planFor(c: (typeof CASES)[number]) {
  return validateCompositionRequest(
    {
      id: 'tone-variant',
      root: {
        component: 'container',
        children: [{ component: c.component, props: { ...c.props, variant: c.variant } }],
      },
    },
    manifest,
  );
}

describe('tone variants registered in the manifest', () => {
  it('manifest lists every React tone variant', () => {
    for (const c of CASES) {
      const comp = manifest.components.find((x) => x.id === c.component);
      expect(comp?.variants, `${c.component} variants`).toContain(c.variant);
    }
  });

  it('plan validation accepts each tone variant', () => {
    for (const c of CASES) {
      const { report } = planFor(c);
      expect(report.ok, `${c.component}/${c.variant}: ${JSON.stringify(report.errors)}`).toBe(true);
    }
  });

  it('React codegen keeps each tone variant', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      expect(planToReactCode(plan!, manifest), `${c.component}/${c.variant}`).toContain(
        `variant="${c.variant}"`,
      );
    }
  });

  it('HTML codegen emits the tone variant class', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      const html = planToHtmlCode(plan!, manifest);
      if (c.component === 'progress') {
        expect(html).toContain('atom-progress-bar atom-progress-warning');
      } else {
        expect(html, `${c.component}/${c.variant}`).toContain(`atom-${c.component}--${c.variant}`);
      }
    }
  });
});
