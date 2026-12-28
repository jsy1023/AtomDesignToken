import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { submitComponentSpec } from '../lib/services/studioRegistryServer';
import { collectDeclaredCssVariables } from '../lib/services/tokenReferenceAudit';
import { compileTokensToCss } from '../src/tokenCompiler';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-refs-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

const baseSpec = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: '별점 평가 칩',
  types: [{ id: 'soft', name: 'Soft', whenToUse: '상품 카드' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary-subtle', textColor: '--atom-color-primary' },
    },
  ],
};

describe('submitComponentSpec token binding references', () => {
  it('refuses a binding to a nonexistent --atom- variable before writing', () => {
    // A typo'd binding used to register successfully, compile to
    // var(--atom-color-does-not-exist), and only fail the next
    // `atomsystem check` — submit itself created the broken SSOT.
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');

    const res = submitComponentSpec(proj, {
      ...baseSpec,
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: { background: '--atom-color-does-not-exist' },
        },
      ],
    });

    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('--atom-color-does-not-exist');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('refuses a property defaultPaletteId naming a nonexistent --atom- variable', () => {
    const proj = createTempProject();
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      properties: [
        {
          key: 'background',
          label: '배경',
          category: 'color',
          defaultPaletteId: '--atom-palette-blue-9999',
        },
      ],
    });
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('--atom-palette-blue-9999');
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('refuses a property default whose token kind contradicts its category', () => {
    // A spacing gap defaulting to a color token registered clean and
    // compiled to a gap declaration the browser drops (the shipped
    // split/grid/stack gap). Existence alone does not catch it.
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      properties: [
        { key: 'gap', label: '간격', category: 'spacing', defaultPaletteId: '--atom-palette-gray-200' },
      ],
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: { gap: '--atom-palette-gray-200' },
        },
      ],
    });
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('category "spacing" requires a dimension token');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('refuses category-mismatched bindings when properties are omitted', () => {
    // The shipped schema template carries no properties, so registration
    // derives the default property set (background=color, paddingX=
    // spacing, ...) from the first variable's bindings. The pre-write
    // category check only judged keys present in spec.properties, so a
    // background bound to a spacing token passed it, scaffolded the
    // component file + barrel export, and only then failed the registry
    // compile — leaving an orphan exported component, a failing check,
    // and a later unrelated submit absorbing the broken bindings into
    // the SSOT behind a success result.
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: { background: '--atom-space-4', paddingX: '--atom-color-primary' },
        },
      ],
    });
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('tokenBindings.background');
    expect((res.errors || []).join(' ')).toContain('tokenBindings.paddingX');
    expect((res.errors || []).join(' ')).toContain('Nothing was written');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'index.ts'))).toBe(false);
  });

  it('still accepts registered variables and consumer-owned external variables', () => {
    const proj = createTempProject();
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: {
            background: '--atom-color-primary-subtle',
            textColor: '--brand-ink',
          },
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it('accepts compiler-generated variables that no SSOT leaf declares', () => {
    // The token compiler emits semantic aliases (--atom-primary),
    // preset variables (--atom-bg-secondary, --atom-color-destructive)
    // and component-token defaults (--atom-btn-px) that never appear as
    // a `variable` leaf. analyze --import binds --atom-bg-secondary, so
    // refusing these broke every import behind a success-shaped audit.
    const proj = createTempProject();
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: {
            background: '--atom-bg-secondary',
            textColor: '--atom-primary',
            borderColor: '--atom-color-destructive',
            paddingX: '--atom-btn-px',
          },
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it('declared variables cover every --atom- variable the compiler emits', () => {
    const ssot = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')
    );
    const declared = collectDeclaredCssVariables(ssot);
    const emitted = new Set<string>();
    for (const match of compileTokensToCss(ssot).matchAll(/^\s+(--atom-[\w-]+):/gm)) {
      emitted.add(match[1]);
    }
    expect([...emitted].filter((v) => !declared.has(v))).toEqual([]);
  });
});
