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
 * Pattern audit (2026-12-19, follow-up to toneVariantManifest): the React
 * presentation vocabulary is still wider than the manifest (studio
 * variables), so plan validation rejects real variant values —
 * ThemeSwitcher dropdown/pills/compact/floating (dropdown is even its
 * default), Progress primary (its default), and Toast action
 * (criteria 1, 2, 3). React codegen already allowlists the ThemeSwitcher
 * and Progress values, but no valid plan could reach them, and Toast
 * action was missing from that allowlist too. Registering the missing
 * studio variables makes the manifest, plan validation, Figma variant
 * sets and both codegens agree with the components.
 */
const CASES: Array<{ component: string; variant: string; props?: Record<string, unknown> }> = [
  { component: 'theme-switcher', variant: 'dropdown' },
  { component: 'theme-switcher', variant: 'pills' },
  { component: 'theme-switcher', variant: 'compact' },
  { component: 'theme-switcher', variant: 'floating' },
  { component: 'progress', variant: 'primary', props: { value: 40 } },
  { component: 'toast', variant: 'action', props: { title: '저장됨' } },
];

function planFor(c: (typeof CASES)[number]) {
  return validateCompositionRequest(
    {
      id: 'presentation-variant',
      root: {
        component: 'container',
        children: [{ component: c.component, props: { ...c.props, variant: c.variant } }],
      },
    },
    manifest,
  );
}

describe('presentation variants registered in the manifest', () => {
  it('manifest lists every React presentation variant', () => {
    for (const c of CASES) {
      const comp = manifest.components.find((x) => x.id === c.component);
      expect(comp?.variants, `${c.component} variants`).toContain(c.variant);
    }
  });

  it('plan validation accepts each presentation variant', () => {
    for (const c of CASES) {
      const { report } = planFor(c);
      expect(report.ok, `${c.component}/${c.variant}: ${JSON.stringify(report.errors)}`).toBe(true);
    }
  });

  it('React codegen keeps each presentation variant', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      expect(planToReactCode(plan!, manifest), `${c.component}/${c.variant}`).toContain(
        `variant="${c.variant}"`,
      );
    }
  });

  it('HTML codegen emits the presentation variant class', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      const html = planToHtmlCode(plan!, manifest);
      if (c.component === 'progress') {
        expect(html).toContain('atom-progress-bar atom-progress-primary');
      } else {
        expect(html, `${c.component}/${c.variant}`).toContain(`atom-${c.component}--${c.variant}`);
      }
    }
  });
});
