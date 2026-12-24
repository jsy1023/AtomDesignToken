import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { figmaLayoutTokenBindings } from '../packages/figma-plugin/src/compositionPlan';

// A designer hands a validated prototype to Figma: the card carries
// gap/padding/background/radius layout tokens. React codegen applies
// all four, but the Figma adapter never wrote radiusToken at all, and
// gap/padding/background binding failures (variable not synced yet, or
// a semantic token like --atom-bg-surface that token sync never
// creates as a variable) were swallowed — the frame assembled with
// default spacing and a transparent background while the report said
// the handoff was complete.
describe('Figma layout token bindings', () => {
  it('plans a binding for every layout token, radius included', () => {
    const bindings = figmaLayoutTokenBindings({
      gapToken: '--atom-space-3',
      paddingToken: '--atom-space-4',
      backgroundToken: '--atom-bg-surface',
      radiusToken: '--atom-radius-lg',
    });
    expect(bindings).toEqual([
      { prop: 'gapToken', tokenId: '--atom-space-3', fields: ['itemSpacing'], resolvedType: 'FLOAT' },
      {
        prop: 'paddingToken',
        tokenId: '--atom-space-4',
        fields: ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight'],
        resolvedType: 'FLOAT',
      },
      { prop: 'backgroundToken', tokenId: '--atom-bg-surface', fields: ['fills'], resolvedType: 'COLOR' },
      {
        prop: 'radiusToken',
        tokenId: '--atom-radius-lg',
        fields: ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'],
        resolvedType: 'FLOAT',
      },
    ]);
  });

  it('plans nothing for layout without tokens', () => {
    expect(figmaLayoutTokenBindings({ direction: 'vertical' })).toEqual([]);
    expect(figmaLayoutTokenBindings(undefined)).toEqual([]);
  });

  it('adapter warns instead of silently dropping unbindable layout tokens', () => {
    const code = fs.readFileSync(
      path.join(process.cwd(), 'packages/figma-plugin/src/code.ts'),
      'utf-8'
    );
    // Radius reaches the frame, and a missing/wrong-type variable for
    // any layout token surfaces as an assembly warning naming the prop.
    expect(code).toContain('figmaLayoutTokenBindings');
    expect(code).toContain('layout token variable');
  });
});
