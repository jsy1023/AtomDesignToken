import { describe, expect, it } from 'vitest';
import { validateTemplate, type ManifestComponent } from '../lib/services/atomManifest';

// A template is a registered composition: the same recorded local
// signature plan validation enforces (propTypes / propOptions /
// nonScalarProps) must hold here too. Before this, a template with
// price="만원" for `price: number` passed manifest generation and
// generated non-compiling JSX, while a template omitting a required
// `items: string[]` was rejected even though no scalar can satisfy
// it and codegen fills a typed placeholder (plan spelling).
function priceTag(): ManifestComponent {
  return {
    id: 'price-tag',
    name: 'PriceTag',
    category: 'local',
    sourcePath: 'src/components/PriceTag.tsx',
    installed: true,
    sourceHash: null,
    props: ['label', 'price', 'soldOut', 'tone', 'items'],
    variants: [],
    types: [],
    statuses: [],
    slots: [],
    tokenBindings: {},
    tokenRefs: [],
    tokenValueHash: '',
    figma: { componentSetName: 'PriceTag', variantProperties: { variant: [], type: [] } },
    exactProps: true,
    requiredProps: ['label', 'price', 'items'],
    propTypes: { label: 'string', price: 'number', soldOut: 'boolean' },
    propOptions: { tone: ['hot', 'cold'] },
    nonScalarProps: { items: 'array' },
  };
}

const tpl = (props: Record<string, unknown>) => ({
  id: 'my',
  name: 'My',
  root: { component: 'price-tag', props },
});

describe('template validation enforces recorded local prop types', () => {
  it('accepts correctly typed props and omits the required array prop', () => {
    expect(
      validateTemplate(tpl({ label: '가격', price: 10000, soldOut: false, tone: 'hot' }), [priceTag()], [])
    ).toEqual([]);
  });

  it('rejects wrong primitive, literal-union and scalar-for-array values', () => {
    const joined = validateTemplate(
      tpl({ label: '가격', price: '만원', soldOut: 'yes', tone: 'warm', items: '예시' }),
      [priceTag()],
      []
    ).join('\n');
    expect(joined).toContain('prop "price" must be a number');
    expect(joined).toContain('prop "soldOut" must be a boolean');
    expect(joined).toContain('prop "tone" must be one of "hot", "cold"');
    expect(joined).toContain('prop "items" is an array');
  });
});
