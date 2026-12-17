import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { resolveTokenAlias } from '../packages/figma-plugin/src/tokenAliases';
import { fixCompositionPlan } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';

// Regression: a plan naming tokens the way people/AI naturally write
// them (`spacing-4`, `color-primary`, `color.primary`, `blue.600`) was
// rejected as malformed and `plan --fix` could not repair it, even
// though each names exactly one registered token. Component names got
// an alias table (dialog -> modal); token refs now resolve the same way.
const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8')
) as AtomManifest;
const tokenIds = manifest.tokens?.ids ?? [];

describe('plan token aliases', () => {
  it('resolves unambiguous natural forms to the registered id', () => {
    expect(resolveTokenAlias('spacing-4', tokenIds)).toBe('--atom-space-4');
    expect(resolveTokenAlias('space-4', tokenIds)).toBe('--atom-space-4');
    expect(resolveTokenAlias('color-primary', tokenIds)).toBe('--atom-color-primary');
    expect(resolveTokenAlias('color.primary', tokenIds)).toBe('--atom-color-primary');
    expect(resolveTokenAlias('spacing.4', tokenIds)).toBe('--atom-space-4');
    expect(resolveTokenAlias('blue.600', tokenIds)).toBe('--atom-palette-blue-600');
    expect(resolveTokenAlias('background-primary', tokenIds)).toBe('--atom-bg-primary');
    expect(resolveTokenAlias('radius-md', tokenIds)).toBe('--atom-radius-md');
    expect(resolveTokenAlias('var(--atom-space-4)', tokenIds)).toBe('--atom-space-4');
    expect(resolveTokenAlias('--atom-space-4', tokenIds)).toBe('--atom-space-4');
  });

  it('never guesses ambiguous or raw values', () => {
    // bg-primary / color-primary / text-primary all end with it.
    expect(resolveTokenAlias('primary', tokenIds)).toBeNull();
    expect(resolveTokenAlias('16px', tokenIds)).toBeNull();
    expect(resolveTokenAlias('#2563eb', tokenIds)).toBeNull();
    expect(resolveTokenAlias('neon-glow', tokenIds)).toBeNull();
  });

  it('validates a plan written with alias token refs and reports mappings', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'card',
          layout: { gapToken: 'spacing-4', paddingToken: 'space-4', backgroundToken: 'color-primary' },
          children: [{ component: 'button', props: { children: '확인' } }],
        },
      },
      manifest
    );
    expect(report.ok).toBe(true);
    expect(plan?.root.layout).toEqual({
      gapToken: '--atom-space-4',
      paddingToken: '--atom-space-4',
      backgroundToken: '--atom-color-primary',
    });
    expect(report.mappings.filter((m) => m.code === 'token-ref-mapped')).toHaveLength(3);
  });

  it('plan --fix repairs alias token refs in place', () => {
    const result = fixCompositionPlan(
      {
        root: {
          component: 'card',
          layout: { gapToken: 'spacing-4', backgroundToken: 'color.primary' },
          children: [{ component: 'button', props: { children: '확인' }, tokenRefs: ['blue.600'] }],
        },
      },
      manifest
    );
    expect(result.ok).toBe(true);
    const fixed = result.fixed as {
      root: { layout: Record<string, string>; children: { tokenRefs?: string[] }[] };
    };
    expect(fixed.root.layout.gapToken).toBe('--atom-space-4');
    expect(fixed.root.layout.backgroundToken).toBe('--atom-color-primary');
    expect(fixed.root.children[0].tokenRefs).toEqual(['--atom-palette-blue-600']);
  });

  it('ambiguous bare word is rejected with the candidates named', () => {
    const { report } = validateCompositionRequest(
      { component: 'card', layout: { backgroundToken: 'primary' } },
      manifest
    );
    expect(report.ok).toBe(false);
    expect(report.errors[0].suggestion).toContain('--atom-color-primary');
    expect(report.errors[0].suggestion).toContain('--atom-bg-primary');
  });
});
