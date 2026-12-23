// Node-level layout direction/align/justify validated and reached the
// HTML/Vue emitter and Figma assembly, but the React emitter emitted
// only the layout tokens: a horizontal action row generated as a plain
// stacked container, silently losing the arrangement the designer
// asked for. justify "space-between" (the only validated spelling)
// also mapped to nothing in the shared CSS align map.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(request: unknown) {
  const { plan, report } = validateCompositionRequest(request, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

const ROW = {
  id: 'action-row',
  root: {
    component: 'container',
    layout: {
      direction: 'horizontal',
      align: 'center',
      justify: 'space-between',
      gapToken: '--atom-space-3',
    },
    children: [
      { component: 'button', props: { variant: 'primary', children: '저장' } },
      { component: 'button', props: { variant: 'secondary', children: '취소' } },
    ],
  },
};

describe('plan node layout in React codegen', () => {
  it('react keeps node direction/align/justify alongside the gap token', () => {
    const code = planToCode(validPlan(ROW), manifest, 'react');
    expect(code).toContain("display: 'flex'");
    expect(code).toContain("flexDirection: 'row'");
    expect(code).toContain("alignItems: 'center'");
    expect(code).toContain("justifyContent: 'space-between'");
    expect(code).toContain("gap: 'var(--atom-space-3)'");
  });

  it('html and vue keep justify space-between', () => {
    for (const format of ['html', 'vue'] as const) {
      const code = planToCode(validPlan(ROW), manifest, format);
      expect(code, format).toContain('flex-direction: row');
      expect(code, format).toContain('align-items: center');
      expect(code, format).toContain('justify-content: space-between');
    }
  });

  it('plan-level justify space-between reaches the wrapper in every format', () => {
    const plan = validPlan({ ...ROW, layout: { justify: 'space-between' } });
    expect(planToCode(plan, manifest, 'react')).toContain("justifyContent: 'space-between'");
    expect(planToCode(plan, manifest, 'html')).toContain('justify-content: space-between');
  });

  // Every shipped template declares node gapToken without direction.
  // gap/align/justify are inert on a block box, while Figma assembly
  // defaults the same layout to a vertical auto-layout frame with
  // itemSpacing — so generated code must establish the flex container
  // (column default, like plan-level layout) or the spacing the
  // designer declared silently does nothing in the prototype.
  it('a gap-only node layout (every shipped template) gets a flex column', () => {
    const plan = validPlan({
      id: 'gap-only',
      root: {
        component: 'container',
        layout: { gapToken: '--atom-space-4' },
        children: [{ component: 'button', props: { children: '확인' } }],
      },
    });
    const code = planToCode(plan, manifest, 'react');
    expect(code).toContain("display: 'flex'");
    expect(code).toContain("flexDirection: 'column'");
    expect(code).toContain("gap: 'var(--atom-space-4)'");
    const html = planToCode(plan, manifest, 'html');
    expect(html).toContain('display: flex');
    expect(html).toContain('flex-direction: column');
  });

  it('align/justify without direction still establish the flex container', () => {
    const plan = validPlan({
      id: 'align-only',
      root: {
        component: 'container',
        layout: { align: 'center', justify: 'space-between' },
        children: [{ component: 'button', props: { children: '확인' } }],
      },
    });
    const code = planToCode(plan, manifest, 'react');
    expect(code).toContain("display: 'flex'");
    expect(code).toContain("alignItems: 'center'");
    expect(code).toContain("justifyContent: 'space-between'");
  });

  it('a padding/background-only node layout gains no flex declarations', () => {
    const plan = validPlan({
      id: 'token-only',
      root: {
        component: 'container',
        layout: { paddingToken: '--atom-space-4', backgroundToken: '--atom-bg-surface' },
        children: [{ component: 'button', props: { children: '확인' } }],
      },
    });
    const code = planToCode(plan, manifest, 'react');
    expect(code).toContain("padding: 'var(--atom-space-4)'");
    expect(code).not.toContain('flexDirection');
  });
});
