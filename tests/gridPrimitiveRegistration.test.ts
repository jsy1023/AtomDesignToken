import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { COMPONENT_MAP, resolveAddName } from '../lib/services/componentDeps';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Grid ships as a React export (Layout.tsx) with responsive atom-grid
// CSS, and the slop audit already keys its 3-column-card rule on a
// `grid` plan node — but grid was never registered, so a homepage plan
// naming it is rejected as unknown-component, `add grid` cannot install
// it, and the slop rule can never fire on a validated plan.
describe('Grid primitive registration', () => {
  it('registers grid in the manifest with cols/gap props and a default slot', () => {
    const grid = manifest.components.find((c) => c.id === 'grid');
    expect(grid, 'grid registered').toBeTruthy();
    expect(grid?.props).toEqual(expect.arrayContaining(['cols', 'gap']));
    expect(grid?.slots).toContain('default');
  });

  it('installs via add grid (Layout.tsx shared source)', () => {
    expect(COMPONENT_MAP.grid).toBe('Layout.tsx');
    expect(resolveAddName('grid')?.name).toBe('grid');
    expect(resolveAddName('Grid')?.name).toBe('grid');
  });

  it('plan grid validates, bad cols/gap rejected, codegen React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'section',
          children: [
            {
              component: 'grid',
              props: { cols: 2, gap: '8' },
              children: [
                { component: 'card', props: { children: '첫째' } },
                { component: 'card', props: { children: '둘째' } },
              ],
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Grid');
    expect(react).toContain('cols={2}');
    expect(react).toContain('gap="8"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-grid atom-grid-cols-2 atom-gap-8');
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('atom-grid atom-grid-cols-2 atom-gap-8');

    for (const props of [{ cols: 5 }, { cols: '2' }, { gap: '7' }, { gap: 8 }]) {
      const bad = validateCompositionRequest(
        { id: 'bad', root: { component: 'grid', props, children: [{ component: 'card' }] } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
