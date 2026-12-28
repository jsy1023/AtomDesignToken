import { describe, expect, it } from 'vitest';
import {
  pickFigmaVariant,
  planCompositionAssembly,
} from '../packages/figma-plugin/src/compositionPlan';

// The token studio matrix capture syncs variant sets named
// `Type=<type>, Variable=<variable>, Status=<status>` (plugin ui.html
// captureComponentMatrixSceneSet), while a composition plan spells the
// same axis `variant` (or `variable` on components whose real prop is
// variable). Assembly must resolve that axis against the synced names:
// otherwise every variant scores the same, the first variant (primary)
// is instantiated whatever the designer asked for, and a destructive
// delete button lands in Figma as a primary one behind a mismatch
// warning for a variant that was in fact synced.
const syncedButtonVariants = [
  'Type=solid, Variable=primary, Status=default',
  'Type=solid, Variable=primary, Status=hover',
  'Type=solid, Variable=primary, Status=disabled',
  'Type=solid, Variable=secondary, Status=default',
  'Type=solid, Variable=destructive, Status=default',
  'Type=outline, Variable=destructive, Status=default',
];

describe('Figma assembly resolves the variant axis against Variable= names', () => {
  it('picks the requested Variable, not the first variant', () => {
    expect(
      pickFigmaVariant(syncedButtonVariants, {
        variant: 'destructive',
        type: 'solid',
        status: 'default',
      })
    ).toEqual({ index: 4, designMatched: true, stateMatched: true });
    expect(
      pickFigmaVariant(syncedButtonVariants, {
        variant: 'secondary',
        type: 'solid',
        status: 'default',
      })
    ).toEqual({ index: 3, designMatched: true, stateMatched: true });
    // A variant that was never synced still reports the mismatch.
    expect(
      pickFigmaVariant(syncedButtonVariants, {
        variant: 'warning',
        type: 'solid',
        status: 'default',
      }).designMatched
    ).toBe(false);
  });

  it('carries a plan variable prop into the assembly step variant', () => {
    const manifest = {
      components: [
        {
          id: 'button',
          variants: ['primary', 'secondary', 'destructive'],
          types: ['solid', 'outline'],
          statuses: ['default', 'disabled'],
          figma: { componentSetName: 'Button' },
        },
      ],
      tokens: { ids: [] },
    } as never;
    const plan = {
      id: 'delete-confirm',
      name: '삭제 확인',
      root: {
        component: 'button',
        props: { children: '삭제', variable: 'destructive', componentType: 'solid' },
      },
    } as never;
    const assembly = planCompositionAssembly(plan, manifest, [
      {
        nodeId: '1',
        name: 'AtomSystem / Button',
        manifestId: 'button',
        isComponentSet: true,
      },
    ]);
    expect(assembly.steps[0].variant).toBe('destructive');
    expect(assembly.steps[0].contentProps).not.toHaveProperty('variable');
  });
});
