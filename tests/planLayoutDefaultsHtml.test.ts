import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// React layout primitives carry defaults (components/ui/Layout.tsx):
// Section spacing=md, Grid cols=3/gap=4, Split ratio=50-50/gap=6/
// align=center, Stack direction=vertical/gap=4/align=stretch/
// justify=start/wrap=false. The HTML/Vue emitter only wrote classes for
// explicitly set props, so the same plan rendered with no section
// rhythm, a single-column grid, a stacked split, and a row-direction
// stack in static markup.
function layoutPlan(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    {
      id: 'home',
      root: {
        component,
        props,
        children: [{ component: 'text', props: { children: '본문' } }],
      },
    },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return plan!;
}

describe('plan layout primitive HTML/Vue defaults', () => {
  it('section defaults to md spacing, explicit none stays bare', () => {
    expect(planToHtmlCode(layoutPlan('section', {}), manifest)).toContain('atom-section-md');
    expect(planToVueCode(layoutPlan('section', {}), manifest)).toContain('atom-section-md');
    const none = planToHtmlCode(layoutPlan('section', { spacing: 'none' }), manifest);
    expect(none).not.toContain('atom-section-md');
    expect(planToHtmlCode(layoutPlan('section', { spacing: 'lg' }), manifest)).toContain('atom-section-lg');
  });

  it('grid defaults to 3 cols and gap 4', () => {
    const html = planToHtmlCode(layoutPlan('grid', {}), manifest);
    expect(html).toContain('atom-grid-cols-3');
    expect(html).toContain('atom-gap-4');
    const explicit = planToHtmlCode(layoutPlan('grid', { cols: 2, gap: '8' }), manifest);
    expect(explicit).toContain('atom-grid-cols-2');
    expect(explicit).toContain('atom-gap-8');
    expect(explicit).not.toContain('atom-grid-cols-3');
  });

  it('split defaults to 50-50, gap 6, align center', () => {
    const html = planToHtmlCode(layoutPlan('split', {}), manifest);
    expect(html).toContain('atom-split-50-50');
    expect(html).toContain('atom-gap-6');
    expect(html).toContain('atom-align-center');
    const explicit = planToVueCode(layoutPlan('split', { ratio: '40-60', gap: '2', align: 'start' }), manifest);
    expect(explicit).toContain('atom-split-40-60');
    expect(explicit).toContain('atom-gap-2');
    expect(explicit).toContain('atom-align-start');
  });

  it('stack defaults to vertical, gap 4, stretch, start, nowrap', () => {
    const html = planToHtmlCode(layoutPlan('stack', {}), manifest);
    expect(html).toContain('atom-stack-vertical');
    expect(html).toContain('atom-gap-4');
    expect(html).toContain('atom-align-stretch');
    expect(html).toContain('atom-justify-start');
    expect(html).toContain('atom-stack-nowrap');
    const explicit = planToHtmlCode(
      layoutPlan('stack', { direction: 'horizontal', gap: '2', align: 'center', justify: 'between', wrap: true }),
      manifest,
    );
    expect(explicit).toContain('atom-stack-horizontal');
    expect(explicit).toContain('atom-gap-2');
    expect(explicit).toContain('atom-align-center');
    expect(explicit).toContain('atom-justify-between');
    expect(explicit).toContain('atom-stack-wrap');
    expect(explicit).not.toContain('atom-stack-nowrap');
  });
});
