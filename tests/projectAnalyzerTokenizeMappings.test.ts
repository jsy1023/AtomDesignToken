import { describe, expect, it } from 'vitest';
import { tokenizeComponentSource } from '../src/projectAnalyzer';

// tokenizeComponentSource rewrote capture-group rules (spacing,
// radius, text) correctly in the code but reported the raw rule
// replacement ("$1-(--space-4)") in mappings, so analyze/import
// consumers saw a replacement that was never applied.
describe('tokenizeComponentSource mapping report', () => {
  it('reports the replacement actually applied for capture-group rules', () => {
    const result = tokenizeComponentSource(
      'export const cls = "p-[16px] rounded-t-[8px] text-[14px]";\n',
    );

    expect(result.tokenizedCode).toContain(
      'p-(--space-4) rounded-t-(--radius-md) text-[length:var(--atom-typography-sm)]',
    );
    expect(result.mappings.map((m) => [m.original, m.replacement])).toEqual([
      ['p-[16px]', 'p-(--space-4)'],
      ['text-[14px]', 'text-[length:var(--atom-typography-sm)]'],
      ['rounded-t-[8px]', 'rounded-t-(--radius-md)'],
    ]);
    for (const mapping of result.mappings) {
      expect(mapping.replacement).not.toContain('$1');
    }
  });
});
