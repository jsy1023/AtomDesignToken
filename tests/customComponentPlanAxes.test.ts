import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createHash } from 'crypto';
import { canonicalStringify, type AtomManifest } from '../lib/services/atomManifest';
import { fixCompositionPlan } from '../lib/services/planFix';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const base = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

/**
 * A component registered with `atomsystem submit` is scaffolded with real
 * variant/variable/componentType/status/size props and the generated AI
 * instructions advertise its types — but plan validation consulted only
 * the hardcoded built-in axis tables, so variable/componentType/size on
 * the custom component were rejected as "no such prop", and React codegen
 * would have dropped them anyway. The manifest now records each
 * component's plan axes; validation, --fix and codegen read them, with
 * the built-in tables as the fallback for older manifests.
 */
const manifestDraft: AtomManifest = {
  ...base,
  components: [
    ...base.components,
    {
      id: 'rating-chip',
      name: 'Rating Chip (별점 평가 칩)',
      category: 'Feedback',
      sourcePath: 'components/ui/RatingChip.tsx',
      installed: true,
      sourceHash: null,
      props: ['variant', 'variable', 'componentType', 'type', 'size', 'status', 'children', 'className'],
      variants: ['primary', 'warning'],
      types: ['soft', 'solid', 'outlined'],
      statuses: ['default', 'hover', 'active', 'focus', 'disabled'],
      slots: [],
      tokenBindings: {},
      tokenRefs: [],
      tokenValueHash: '',
      planAxes: { variant: true, variable: true, componentType: true, status: true, sizes: ['sm', 'md', 'lg'] },
      figma: { componentSetName: 'RatingChip', variantProperties: { variant: ['primary', 'warning'], type: ['soft', 'solid', 'outlined'] } },
    },
  ],
};

const { contentHash: _stale, ...manifestBody } = manifestDraft;
const manifest: AtomManifest = {
  ...manifestBody,
  contentHash: createHash('sha256').update(canonicalStringify(manifestBody)).digest('hex'),
};

function planWith(props: Record<string, unknown>) {
  return validateCompositionRequest(
    { id: 'custom', root: { component: 'rating-chip', props } },
    manifest,
  );
}

describe('custom (submit-registered) component plan axes', () => {
  it('accepts variable/componentType/size/status the scaffold implements', () => {
    const { plan, report } = planWith({
      variable: 'warning',
      componentType: 'solid',
      size: 'lg',
      status: 'hover',
      children: '4.5',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('variable="warning"');
    expect(code).toContain('componentType="solid"');
    expect(code).toContain('size="lg"');
    expect(code).toContain('status="hover"');
  });

  it('accepts the type alias and variant spelling too', () => {
    const { plan, report } = planWith({ type: 'outlined', variant: 'primary', children: '4.5' });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('componentType="outlined"');
    expect(code).toContain('variant="primary"');
  });

  it('still rejects values outside the registered axes', () => {
    for (const props of [
      { componentType: 'bogus' },
      { variable: 'bogus' },
      { size: 'xl' },
    ]) {
      const { report } = planWith({ ...props, children: '4.5' });
      expect(report.ok, JSON.stringify(props)).toBe(false);
    }
  });

  it('plan --fix keeps supported axes instead of stripping them', () => {
    const result = fixCompositionPlan(
      {
        id: 'fix-custom',
        root: {
          component: 'rating-chip',
          props: { variable: 'warning', componentType: 'solid', size: 'lg', children: '4.5' },
        },
      },
      manifest,
    );
    expect(result.fixes).toEqual([]);
    expect(result.ok, JSON.stringify(result.report.errors)).toBe(true);
  });

  it('built-in components keep their narrower axes', () => {
    const { report } = validateCompositionRequest(
      { id: 'builtin', root: { component: 'accordion', props: { variable: 'default', items: '제목:내용' } } },
      manifest,
    );
    expect(report.ok).toBe(false);
    expect(report.errors.map((e) => e.code)).toContain('unknown-variable');
  });
});

