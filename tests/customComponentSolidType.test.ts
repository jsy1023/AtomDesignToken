import { describe, expect, it } from 'vitest';
import { generateComponentTsx, validateSubmissionSpec } from '../lib/services/componentScaffold';
import { exportStudioCustomComponentStyles } from '../lib/services/studioEngine';
import type { StudioComponentDefinition } from '../lib/data/studioData';

// A designer registers a custom component whose types promise soft /
// solid / outlined (the `atomsystem schema` example). Plan validation
// accepts componentType="solid", but the scaffolded React component and
// the shipped CSS used to render it exactly like soft: the solid fill
// never appeared, and outlined text used the border token (amber-300
// for warning — near-invisible on a transparent background).
const specInput = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: 'Score chip',
  types: [
    { id: 'soft', name: 'Soft', whenToUse: 'Inline labels' },
    { id: 'solid', name: 'Solid', whenToUse: 'High-contrast fill' },
    { id: 'outlined', name: 'Outlined', whenToUse: 'On tinted surfaces' },
  ],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      variableRole: 'primary',
      tokenBindings: {
        background: '--atom-color-primary-subtle',
        textColor: '--atom-color-primary',
        borderColor: '--atom-color-primary',
      },
    },
    {
      id: 'warning',
      name: 'Warning',
      variableRole: 'warning',
      tokenBindings: {
        background: '--atom-palette-amber-50',
        textColor: '--atom-palette-amber-700',
        borderColor: '--atom-palette-amber-300',
      },
    },
  ],
};

describe('custom component solid/outlined types', () => {
  it('scaffolded React component fills solid from the semantic role tokens', () => {
    const valid = validateSubmissionSpec(specInput);
    expect(valid.valid).toBe(true);
    if (!valid.valid) return;
    const tsx = generateComponentTsx(valid.spec);
    expect(tsx).toContain('isSolid');
    expect(tsx).toContain("'primary': { background: 'var(--atom-color-primary)', color: 'var(--atom-text-on-primary)' }");
    expect(tsx).toContain("'warning': { background: 'var(--atom-color-warning)', color: 'var(--atom-text-on-warning)' }");
    // Outlined/ghost text must be the readable text token, not the
    // (possibly pale) border token.
    expect(tsx).not.toContain('isOutlined || isGhost ? borderToken');
  });

  it('shipped CSS gives HTML/Vue output a solid fill and transparent outlined surface', () => {
    const comp = {
      id: 'rating-chip',
      name: 'Rating Chip',
      types: specInput.types,
      variables: specInput.variables,
    } as unknown as StudioComponentDefinition;
    const css = exportStudioCustomComponentStyles([comp]);
    expect(css).toContain('.atom-rating-chip.atom-rating-chip--warning.atom-rating-chip--solid');
    expect(css).toContain('background-color: var(--atom-color-warning);');
    expect(css).toContain('color: var(--atom-text-on-warning);');
    expect(css).toContain('[data-component="rating-chip"][data-variable="primary"][data-type="outlined"]');
    expect(css).toContain('background-color: transparent;');
  });

  it('explicit typeBindings still win over the solid default', () => {
    const comp = {
      id: 'rating-chip',
      name: 'Rating Chip',
      types: specInput.types,
      variables: [
        {
          ...specInput.variables[0],
          typeBindings: { solid: { background: '--atom-palette-blue-900' } },
        },
      ],
    } as unknown as StudioComponentDefinition;
    const css = exportStudioCustomComponentStyles([comp]);
    expect(css).toContain('background-color: var(--atom-palette-blue-900);');
    expect(css).not.toContain('.atom-rating-chip--primary.atom-rating-chip--solid');
  });
});
