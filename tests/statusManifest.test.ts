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
 * Pattern audit (2026-12-19, follow-up to the variant manifest audits):
 * the status axis has the same gap the variant axis had. Alert, Badge,
 * Button, Input and Toast all take a React `status` prop
 * (default/hover/active/focus/disabled/loading) and React codegen already
 * allowlists it (SUPPORTS_STATUS + INTERACTIVE_STATUSES), but the manifest
 * `statuses` list is empty for all five (only theme-switcher registers
 * any). An empty enum list makes plan validation accept ANY status string
 * unchecked, the generated AI instructions show no statuses to use, and
 * HTML codegen emits the dead class atom-<component>--loading instead of
 * the atom-status--loading class the shipped CSS actually styles
 * (criteria 1, 2, 3). Registering
 * supportedStatuses in the studio seed and tokens.json SSOT makes the
 * manifest, plan validation, Figma variant sets and both codegens agree
 * with the components.
 */
const STATUSES = ['default', 'hover', 'active', 'focus', 'disabled', 'loading'];
const CASES: Array<{ component: string; props?: Record<string, unknown> }> = [
  { component: 'alert', props: { title: '알림' } },
  { component: 'badge' },
  { component: 'button' },
  { component: 'input', props: { label: '이름' } },
  { component: 'toast', props: { title: '저장됨' } },
];

function planFor(c: (typeof CASES)[number], status: string) {
  return validateCompositionRequest(
    {
      id: 'status-manifest',
      root: {
        component: 'container',
        children: [{ component: c.component, props: { ...c.props, status } }],
      },
    },
    manifest,
  );
}

describe('interactive statuses registered in the manifest', () => {
  it('manifest lists every React status for the five status components', () => {
    for (const c of CASES) {
      const comp = manifest.components.find((x) => x.id === c.component);
      expect(comp?.statuses, `${c.component} statuses`).toEqual(STATUSES);
    }
  });

  it('plan validation accepts each status', () => {
    for (const c of CASES) {
      for (const status of STATUSES) {
        const { report } = planFor(c, status);
        expect(report.ok, `${c.component}/${status}: ${JSON.stringify(report.errors)}`).toBe(true);
      }
    }
  });

  it('plan validation rejects an unregistered status', () => {
    for (const c of CASES) {
      const { report } = planFor(c, 'bogus');
      expect(report.ok, `${c.component}/bogus`).toBe(false);
      expect(report.errors.map((e) => e.code)).toContain('unknown-status');
    }
  });

  it('React codegen keeps the status prop', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c, 'loading');
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      expect(planToReactCode(plan!, manifest), c.component).toContain('status="loading"');
    }
  });

  it('HTML codegen emits the status class', () => {
    for (const c of CASES) {
      const { plan, report } = planFor(c, 'loading');
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      expect(planToHtmlCode(plan!, manifest), c.component).toContain('atom-status--loading');
    }
  });
});
