import { describe, expect, it } from 'vitest';
import { validateSubmissionSpec } from '../lib/services/componentScaffold';
import { exportStudioCustomComponentStyles } from '../lib/services/studioEngine';
import type { StudioComponentDefinition } from '../lib/data/studioData';

const base = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: 'Semantic rating badge',
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary' },
    },
  ],
};

function specWithTraits(visualTraits: Record<string, unknown>) {
  return {
    ...base,
    types: [{ id: 'pill', name: 'Pill', whenToUse: 'Inline labels', visualTraits }],
  };
}

function componentWithTraits(visualTraits: Record<string, unknown>): StudioComponentDefinition {
  return {
    id: 'rating-chip',
    name: 'Rating Chip',
    category: 'Feedback',
    description: 'Semantic rating badge',
    types: [{ id: 'pill', name: 'Pill', whenToUse: 'Inline labels', visualTraits }],
    variables: [
      {
        id: 'primary',
        name: 'Primary',
        tokenBindings: { background: '--atom-color-primary' },
      },
    ],
  } as unknown as StudioComponentDefinition;
}

describe('visualTraits borderRadius/shadow CSS values', () => {
  it('accepts token scale names, variable names, var() and raw CSS lengths', () => {
    for (const borderRadius of ['full', 'md', '--atom-radius-full', 'var(--atom-radius-full)', '8px', '50%']) {
      expect(validateSubmissionSpec(specWithTraits({ borderRadius })).valid, borderRadius).toBe(true);
    }
    for (const shadow of ['none', 'sm', '--atom-shadow-md', 'var(--atom-shadow-md)', '0 1px 2px rgba(0, 0, 0, 0.1)']) {
      expect(validateSubmissionSpec(specWithTraits({ shadow })).valid, shadow).toBe(true);
    }
  });

  it('rejects bare words that would emit invalid CSS declarations', () => {
    const radius = validateSubmissionSpec(specWithTraits({ borderRadius: 'banana' }));
    expect(radius.valid).toBe(false);
    if (!radius.valid) expect(radius.errors.join(' ')).toContain('visualTraits.borderRadius');

    const shadow = validateSubmissionSpec(specWithTraits({ shadow: 'elevated' }));
    expect(shadow.valid).toBe(false);
    if (!shadow.valid) expect(shadow.errors.join(' ')).toContain('visualTraits.shadow');
  });

  it('rejects malformed raw shadows that merely contain a digit', () => {
    for (const shadow of ['1px 2px banana', '1px', '1px 2px 3px 4px 5px', 'inset inset 1px 2px', '1px 2px,', '0 1px 2px rgba(0, 0, 0, 0.1), elevated']) {
      const result = validateSubmissionSpec(specWithTraits({ shadow }));
      expect(result.valid, shadow).toBe(false);
      if (!result.valid) expect(result.errors.join(' ')).toContain('visualTraits.shadow');
    }
    for (const shadow of [
      'inset 0 1px 2px #00000033',
      '0 0 0 2px var(--atom-bg-primary), 0 0 0 4px var(--atom-primary)',
      'red 1px 2px',
      'calc(1px) calc(2px) color-mix(in srgb, var(--atom-primary) 30%, transparent)',
    ]) {
      expect(validateSubmissionSpec(specWithTraits({ shadow })).valid, shadow).toBe(true);
    }
  });

  it('normalizes scale and variable names to var() in generated CSS', () => {
    const css = exportStudioCustomComponentStyles([
      componentWithTraits({ hasBorder: true, borderRadius: 'full', shadow: 'sm' }),
    ]);
    expect(css).toContain('border-radius: var(--atom-radius-full);');
    expect(css).toContain('box-shadow: var(--atom-shadow-sm);');
    expect(css).not.toContain('border-radius: full;');
    expect(css).not.toContain('box-shadow: sm;');

    const varCss = exportStudioCustomComponentStyles([
      componentWithTraits({ borderRadius: '--atom-radius-lg', shadow: '--atom-shadow-md' }),
    ]);
    expect(varCss).toContain('border-radius: var(--atom-radius-lg);');
    expect(varCss).toContain('box-shadow: var(--atom-shadow-md);');
  });

  it('refuses to export a registry whose visualTraits would emit invalid CSS', () => {
    expect(() =>
      exportStudioCustomComponentStyles([componentWithTraits({ borderRadius: 'banana' })])
    ).toThrow(/borderRadius/);
  });
});
