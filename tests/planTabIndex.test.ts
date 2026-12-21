import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan tabIndex): a scrollable region (wide Table, Card
// panel) needs tabIndex={0} so keyboard users can scroll it, and
// tabIndex={-1} makes a heading/panel a programmatic focus target —
// React components accept it (native spread / explicit prop), but a
// composition plan setting tabIndex was rejected as an unknown prop,
// so generated screens could not express either. Positive values
// break the natural tab order, so only -1 and 0 are valid plan values.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('plan tabIndex prop', () => {
  it('validates -1/0 and every codegen keeps it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'card',
          props: { children: '패널', tabIndex: 0, 'aria-label': '스크롤 패널' },
          children: [{ component: 'heading', props: { children: '제목', tabIndex: -1 } }],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('tabIndex={0}');
    expect(react).toContain('tabIndex={-1}');
    for (const code of [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)]) {
      expect(code).toContain('tabindex="0"');
      expect(code).toContain('tabindex="-1"');
    }
  });

  it('rejects positive and non-numeric tabIndex', () => {
    for (const tabIndex of [1, 5, '0', true, 0.5]) {
      const bad = validateCompositionRequest(
        { root: { component: 'card', props: { children: '패널', tabIndex } } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(tabIndex)).toBe(false);
    }
  });

  it('React DataAttrs forwards tabIndex for custom components', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'ui', 'dataAttrs.ts'),
      'utf-8',
    );
    expect(source).toContain('tabIndex?: number');
    expect(source).toContain("key === 'tabIndex'");
  });
});
