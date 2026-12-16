import { describe, expect, it } from 'vitest';
import { diffCompositionPlans, formatPlanDiffLines } from '../lib/services/planDiff';

const base = {
  root: {
    component: 'container',
    children: [
      { component: 'button', variant: 'primary', props: { children: '확인' } },
    ],
  },
};

describe('diffCompositionPlans', () => {
  it('returns no entries for identical plans', () => {
    expect(diffCompositionPlans(base, structuredClone(base))).toEqual([]);
    expect(formatPlanDiffLines([])[0]).toContain('동일');
  });

  it('reports changed variant with node path', () => {
    const next = structuredClone(base);
    next.root.children[0].variant = 'secondary';
    const entries = diffCompositionPlans(base, next);
    expect(entries).toEqual([
      { path: 'root.children[0](button).variant', kind: 'changed', before: 'primary', after: 'secondary' },
    ]);
  });

  it('reports added and removed nodes', () => {
    const next = structuredClone(base);
    next.root.children.push({ component: 'badge', variant: 'success', props: { children: '완료' } } as never);
    expect(diffCompositionPlans(base, next)[0].kind).toBe('added');
    expect(diffCompositionPlans(next, base)[0].kind).toBe('removed');
  });
});
