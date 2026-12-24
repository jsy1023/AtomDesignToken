import { describe, expect, it } from 'vitest';
import { pickFigmaVariant } from '../packages/figma-plugin/src/compositionPlan';

// A designer assembling a plan in Figma whose synced component set lacks
// both the requested design variant and the requested state variant must
// hear about both. The adapter used to key the design-variant warning on
// the combined match flag, so a state miss suppressed the design warning
// and a wrong variant landed behind a complete-looking report.
describe('Figma variant pick mismatch reporting', () => {
  it('separates design-axis mismatch from state mismatch', () => {
    // Design matches, state missing: only the state is manual.
    expect(
      pickFigmaVariant(['variant=primary, state=default'], {
        variant: 'primary',
        state: [['disabled']],
      })
    ).toEqual({ index: 0, designMatched: true, stateMatched: false });

    // Both missing: the design mismatch must still be reported.
    expect(
      pickFigmaVariant(['variant=secondary, state=default'], {
        variant: 'primary',
        state: [['disabled']],
      })
    ).toEqual({ index: 0, designMatched: false, stateMatched: false });

    // Size/status are design axes too, not just variant/type.
    expect(
      pickFigmaVariant(['variant=primary, size=sm, status=info'], {
        variant: 'primary',
        size: 'lg',
        status: 'danger',
      })
    ).toEqual({ index: 0, designMatched: false, stateMatched: true });

    // Exact match on every axis.
    expect(
      pickFigmaVariant(
        ['variant=secondary, state=disabled', 'variant=primary, size=lg, state=disabled'],
        { variant: 'primary', size: 'lg', state: [['disabled']] }
      )
    ).toEqual({ index: 1, designMatched: true, stateMatched: true });
  });
});
