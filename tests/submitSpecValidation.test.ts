import { describe, expect, it } from 'vitest';
import { generateComponentTsx, validateSubmissionSpec } from '../lib/services/componentScaffold';
import { AI_COMPONENT_SUBMISSION_TEMPLATE } from '../lib/data/studioData';

const base = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: 'Semantic rating badge',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'Inline labels' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary' },
    },
  ],
};

function errorsOf(spec: unknown): string[] {
  const result = validateSubmissionSpec(spec);
  expect(result.valid).toBe(false);
  return result.valid ? [] : result.errors;
}

describe('validateSubmissionSpec strictness', () => {
  it('accepts the shipped template and a minimal valid spec', () => {
    expect(validateSubmissionSpec(AI_COMPONENT_SUBMISSION_TEMPLATE).valid).toBe(true);
    expect(validateSubmissionSpec(base).valid).toBe(true);
  });

  it('rejects unknown top-level keys instead of silently dropping them', () => {
    // A lowercase typo used to register the scaffold while the author's
    // componentCode vanished, with submit still reporting success.
    const errors = errorsOf({ ...base, componentcode: 'export const X = 1;' });
    expect(errors.join(' ')).toContain('"componentcode"');
    expect(errors.join(' ')).toContain('"componentCode"');
  });

  it('rejects duplicate type and variable ids', () => {
    expect(
      errorsOf({
        ...base,
        types: [...base.types, { id: 'soft', name: 'Soft 2', whenToUse: 'Again' }],
      }).join(' ')
    ).toContain('duplicate');
    expect(
      errorsOf({
        ...base,
        variables: [
          ...base.variables,
          { id: 'primary', name: 'Primary 2', tokenBindings: { background: '--atom-color-danger' } },
        ],
      }).join(' ')
    ).toContain('duplicate');
  });

  it('rejects unknown statuses and variable roles', () => {
    expect(errorsOf({ ...base, supportedStatuses: ['default', 'hovver'] }).join(' ')).toContain(
      'hovver'
    );
    expect(
      errorsOf({
        ...base,
        variables: [{ ...base.variables[0], supportedStatuses: ['pressed'] }],
      }).join(' ')
    ).toContain('pressed');
    expect(
      errorsOf({ ...base, variables: [{ ...base.variables[0], variableRole: 'primery' }] }).join(
        ' '
      )
    ).toContain('primery');
  });

  it('rejects non-string token binding values instead of emptying the bindings', () => {
    const errors = errorsOf({
      ...base,
      variables: [{ id: 'primary', name: 'Primary', tokenBindings: { background: 123 } }],
    });
    expect(errors.join(' ')).toContain('tokenBindings.background');
  });

  it('rejects malformed properties instead of coercing them', () => {
    expect(
      errorsOf({
        ...base,
        properties: [
          { key: 'background', label: 'BG', category: 'colour', defaultPaletteId: '--atom-color-primary' },
        ],
      }).join(' ')
    ).toContain('colour');
    expect(errorsOf({ ...base, properties: 'background' }).join(' ')).toContain('properties');
  });

  it('rejects type/variable ids and bindings that would inject into generated TSX/CSS', () => {
    // Ids land in generated string literals, class selectors, and
    // custom-property names; binding values land in var(...) declarations.
    expect(
      errorsOf({
        ...base,
        types: [{ id: "soft'; evil(); //", name: 'Soft', whenToUse: 'x' }],
      }).join(' ')
    ).toContain('types[0].id');
    expect(
      errorsOf({
        ...base,
        variables: [
          { id: 'primary} body{display:none} .x{', name: 'P', tokenBindings: { background: '--atom-color-primary' } },
        ],
      }).join(' ')
    ).toContain('variables[0].id');
    expect(
      errorsOf({
        ...base,
        variables: [
          {
            id: 'primary',
            name: 'P',
            tokenBindings: { background: '--atom-color-primary); } body{display:none} /*' },
          },
        ],
      }).join(' ')
    ).toContain('tokenBindings.background');
    expect(
      errorsOf({
        ...base,
        properties: [
          { key: 'background;evil', label: 'BG', category: 'color', defaultPaletteId: 'red; } x{' },
        ],
      }).join(' ')
    ).toContain('properties[0]');
  });

  it('keeps a description containing */ inside the generated comment', () => {
    const result = validateSubmissionSpec({
      ...base,
      description: 'x */\nconsole.log("INJECTED");\n/*',
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      const tsx = generateComponentTsx(result.spec);
      expect(tsx).not.toContain('x */');
      expect(tsx).toContain('x * /');
    }
  });

  it('rejects trailing/consecutive hyphens that collide on the scaffolded file', () => {
    // "evil-" and "evil--chip" are distinct ids from "evil"/"evil-chip"
    // but scaffold to the same PascalCase file, so the second
    // registration silently pointed at the first component's code.
    for (const id of ['evil-', 'evil--chip']) {
      expect(errorsOf({ ...base, id }).join(' ')).toContain('kebab-case');
    }
    expect(
      errorsOf({ ...base, types: [{ id: 'soft-', name: 'Soft', whenToUse: 'w' }] }).join(' ')
    ).toContain('types[0].id');
    expect(
      errorsOf({
        ...base,
        variables: [
          { id: 'primary--x', name: 'P', tokenBindings: { background: '--atom-color-primary' } },
        ],
      }).join(' ')
    ).toContain('variables[0].id');
    // Uppercase still normalizes to the registered lowercase id, so a
    // resubmit collides by id instead of creating a second registration.
    const upper = validateSubmissionSpec({ ...base, id: 'RATING-CHIP' });
    expect(upper.valid).toBe(true);
    if (upper.valid) expect(upper.spec.id).toBe('rating-chip');
  });

  it('rejects wrong-typed optional fields instead of ignoring them', () => {
    expect(errorsOf({ ...base, componentCode: 42 }).join(' ')).toContain('componentCode');
    expect(errorsOf({ ...base, overwriteCode: 'yes' }).join(' ')).toContain('overwriteCode');
    expect(errorsOf({ ...base, supportedStatuses: 'default' }).join(' ')).toContain(
      'supportedStatuses'
    );
  });
});
