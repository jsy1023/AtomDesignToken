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

// Stack ships as a React export (Layout.tsx) with atom-stack flex CSS,
// but was never registered: plans alias it to layout and lose
// direction/gap/align/justify/wrap, and `add stack` cannot install it.
describe('Stack primitive registration', () => {
  it('registers stack in the manifest with layout props and a default slot', () => {
    const stack = manifest.components.find((c) => c.id === 'stack');
    expect(stack, 'stack registered').toBeTruthy();
    expect(stack?.props).toEqual(
      expect.arrayContaining(['direction', 'gap', 'align', 'justify', 'wrap']),
    );
    expect(stack?.slots).toContain('default');
  });

  it('installs via add stack (Layout.tsx shared source)', () => {
    expect(COMPONENT_MAP.stack).toBe('Layout.tsx');
    expect(resolveAddName('stack')?.name).toBe('stack');
    expect(resolveAddName('Stack')?.name).toBe('stack');
  });

  it('plan stack validates, bad values rejected, codegen React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'section',
          children: [
            {
              component: 'stack',
              props: {
                direction: 'horizontal',
                gap: '3',
                align: 'center',
                justify: 'between',
                wrap: true,
              },
              children: [
                { component: 'text', props: { children: '첫째' } },
                { component: 'text', props: { children: '둘째' } },
              ],
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Stack');
    expect(react).toContain('direction="horizontal"');
    expect(react).toContain('gap="3"');
    expect(react).toContain('align="center"');
    expect(react).toContain('justify="between"');
    expect(react).toContain('wrap');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain(
      'atom-stack atom-stack-horizontal atom-gap-3 atom-align-center atom-justify-between atom-stack-wrap',
    );
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain(
      'atom-stack atom-stack-horizontal atom-gap-3 atom-align-center atom-justify-between atom-stack-wrap',
    );

    for (const props of [
      { direction: 'row' },
      { gap: '7' },
      { gap: 3 },
      { align: 'baseline' },
      { justify: 'evenly' },
      { wrap: 'true' },
    ]) {
      const bad = validateCompositionRequest(
        { id: 'bad', root: { component: 'stack', props, children: [{ component: 'text' }] } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
