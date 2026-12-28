import { describe, expect, it } from 'vitest';
import { planCompositionAssembly } from '../packages/figma-plugin/src/compositionPlan';

// The studio matrix capture syncs only Type x Variable x
// Status(default/hover/disabled) at the default size. A plan asking for
// status=loading or size=lg therefore lands in Figma as a different
// variant (assembly warns there), but the dry-run used to report
// contentComplete=true — the designer/AI was told the handoff was
// finished when two design axes would silently not apply.
const manifest = {
  components: [
    {
      id: 'button',
      variants: ['primary', 'destructive'],
      types: ['solid', 'outline'],
      statuses: ['default', 'hover', 'disabled', 'loading'],
      figma: { componentSetName: 'Button' },
    },
  ],
  tokens: { ids: [] },
} as never;

function assemblyFor(props: Record<string, string>, variantNames?: string[]) {
  const plan = {
    id: 'pay',
    name: '결제',
    root: { component: 'button', props: { children: '결제하기', ...props } },
  } as never;
  return planCompositionAssembly(plan, manifest, [
    {
      nodeId: '1',
      name: 'AtomSystem / Button',
      manifestId: 'button',
      isComponentSet: true,
      ...(variantNames ? { variantNames } : {}),
    } as never,
  ]);
}

describe('Figma dry-run reports design axes the capture cannot apply', () => {
  it('flags status/size outside the captured matrix and blocks contentComplete', () => {
    const assembly = assemblyFor({
      variant: 'primary',
      componentType: 'solid',
      status: 'loading',
      size: 'lg',
    });
    expect(assembly.ready).toBe(true);
    expect(assembly.unappliedDesignProps).toEqual([
      { path: 'root', componentId: 'button', prop: 'status', value: 'loading' },
      { path: 'root', componentId: 'button', prop: 'size', value: 'lg' },
    ]);
    expect(assembly.contentComplete).toBe(false);
  });

  it('captured status and default size stay complete', () => {
    const assembly = assemblyFor({
      variant: 'primary',
      componentType: 'solid',
      status: 'hover',
      size: 'md',
    });
    expect(assembly.unappliedDesignProps).toEqual([]);
    expect(assembly.contentComplete).toBe(true);
  });

  it('a synced set that really carries Size/Status axes applies them', () => {
    const assembly = assemblyFor(
      { variant: 'primary', componentType: 'solid', status: 'loading', size: 'lg' },
      ['Type=solid, Variable=primary, Status=loading, Size=lg']
    );
    expect(assembly.unappliedDesignProps).toEqual([]);
    expect(assembly.contentComplete).toBe(true);
  });

  it('with real variant names, a missing variant is reported too', () => {
    const assembly = assemblyFor(
      { variant: 'destructive', componentType: 'solid', status: 'default' },
      ['Type=solid, Variable=primary, Status=default']
    );
    expect(assembly.unappliedDesignProps).toEqual([
      { path: 'root', componentId: 'button', prop: 'variant', value: 'destructive' },
    ]);
    expect(assembly.contentComplete).toBe(false);
  });
});
