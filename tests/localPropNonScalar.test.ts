import { createHash } from 'crypto';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildComponentExample } from '../lib/services/componentExamples';
import {
  canonicalStringify,
  extractSourceProps,
  type AtomManifest,
} from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { readTextFileSync } from './helpers/readText';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  readTextFileSync(path.join(REPO, 'atom.manifest.json'))
) as AtomManifest;

function localManifestWithProductCard(): AtomManifest {
  const card = manifest.components.find((c) => c.id === 'card')!;
  const local = {
    ...manifest,
    components: [
      ...manifest.components,
      {
        ...card,
        id: 'product-card',
        name: 'ProductCard (product-card)',
        origin: 'local' as const,
        sourcePath: 'src/components/ProductCard.tsx',
        props: ['title', 'items', 'onSelect', 'range'],
        variants: ['default'],
        types: ['standard'],
        statuses: ['default'],
        planAxes: { variant: false, variable: false, componentType: false, status: false, sizes: [] },
        requiredProps: ['title', 'items', 'onSelect', 'range'],
        propTypes: { title: 'string' },
        nonScalarProps: { items: 'array', onSelect: 'callback', range: 'object' },
        exactProps: true,
        slots: [],
        tokenRefs: [],
      },
    ],
  } as unknown as AtomManifest;
  const { contentHash: _stale, ...withoutHash } = local;
  local.contentHash = createHash('sha256').update(canonicalStringify(withoutHash)).digest('hex');
  return local;
}

describe('local component non-scalar props', () => {
  it('records array/callback/object kinds from the source signature', () => {
    const extracted = extractSourceProps(
      [
        'interface ProductCardProps {',
        '  title: string;',
        '  items: string[];',
        '  tags?: ReadonlyArray<string>;',
        '  onSelect: (id: string) => void;',
        '  onClose?: () => void;',
        '  range: { min: number; max: number };',
        '  meta?: Record<string, string>;',
        '  either: string | string[];',
        '  rich: SomeNamedType;',
        '}',
        'export function ProductCard(props: ProductCardProps) { return null; }',
      ].join('\n'),
      'ProductCard'
    );
    expect(extracted?.nonScalar).toEqual({
      items: 'array',
      tags: 'array',
      onSelect: 'callback',
      onClose: 'callback',
      range: 'object',
      meta: 'object',
    });
    // A scalar alternative stays settable from a plan.
    expect(extracted?.types?.either).toBe('string');
  });

  it('rejects scalar plan values for non-scalar props and accepts omission', () => {
    const local = localManifestWithProductCard();
    const bad = validateCompositionRequest(
      {
        id: 'bad',
        name: 'bad',
        root: {
          component: 'product-card',
          props: { title: 'x', items: '예시', onSelect: '예시', range: '예시' },
        },
      },
      local
    );
    expect(bad.report.ok).toBe(false);
    expect(bad.report.errors.map((e) => e.path)).toEqual(
      expect.arrayContaining(['root.props.items', 'root.props.onSelect', 'root.props.range'])
    );

    const good = validateCompositionRequest(
      {
        id: 'good',
        name: 'good',
        root: { component: 'product-card', props: { title: 'x' } },
      },
      local
    );
    expect(good.report.ok, JSON.stringify(good.report.errors)).toBe(true);
  });

  it('fills required non-scalar props in examples with compiling placeholders', () => {
    const local = localManifestWithProductCard();
    const component = local.components.find((c) => c.id === 'product-card')!;
    const example = buildComponentExample(local, component);
    expect(example.reactCode).toContain('items={[]}');
    expect(example.reactCode).toContain('onSelect={() => {}}');
    expect(example.reactCode).toContain('range={{} as never}');
    expect(example.reactCode).not.toContain('items="예시"');
  });
});
