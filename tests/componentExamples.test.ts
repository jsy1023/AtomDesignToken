import { readTextFileSync } from './helpers/readText';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildComponentExamples, renderComponentExamplesMarkdown } from '../lib/services/componentExamples';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { createHash } from 'crypto';
import { canonicalStringify, type AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(readTextFileSync(path.join(REPO, 'atom.manifest.json'))) as AtomManifest;

describe('component usage examples generated from manifest', () => {
  it('covers every registered component with a validated plan example', () => {
    const examples = buildComponentExamples(manifest);
    expect(examples.map((e) => e.id).sort()).toEqual(manifest.components.map((c) => c.id).sort());
    for (const example of examples) {
      const { report } = validateCompositionRequest(example.plan, manifest);
      expect(report.ok, `${example.id}: ${JSON.stringify(report.errors)}`).toBe(true);
      expect(example.reactCode).toContain('export function');
      expect(example.reactCode).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    }
  });

  it('uses registered variants/types and slot children from manifest props', () => {
    const examples = buildComponentExamples(manifest);
    const button = examples.find((e) => e.id === 'button');
    expect(button?.plan.root.props?.variant).toBe('primary');
    const card = examples.find((e) => e.id === 'card');
    expect(card?.slots).toContain('default');
    expect(card?.plan.root.children?.map((c) => c.component)).toEqual(['badge', 'button']);
  });

  it('builds examples for auto-discovered local components with exact props', () => {
    // A designer's own ReservationCard (required title, no design axes)
    // used to break every example: the generator assumed the built-in
    // variant/status axes and never filled required props, so MCP
    // get_component_spec failed with an internal error for any id.
    const card = manifest.components.find((c) => c.id === 'card')!;
    const localManifest = {
      ...manifest,
      components: [
        ...manifest.components,
        {
          ...card,
          id: 'reservation-card',
          name: 'ReservationCard (reservation-card)',
          origin: 'local' as const,
          sourcePath: 'src/components/stay/ReservationCard.tsx',
          props: ['title', 'children'],
          variants: ['default'],
          types: ['standard'],
          statuses: ['default', 'hover', 'active', 'focus', 'disabled'],
          planAxes: { variant: false, variable: false, componentType: false, status: false, sizes: [] },
          requiredProps: ['title'],
          exactProps: true,
          slots: ['default'],
          tokenRefs: [],
        },
        {
          ...card,
          id: 'price-tag',
          name: 'PriceTag (price-tag)',
          origin: 'local' as const,
          sourcePath: 'src/components/stay/PriceTag.tsx',
          props: ['label', 'value', 'price', 'soldOut'],
          variants: ['default'],
          types: ['standard'],
          statuses: ['default'],
          planAxes: { variant: false, variable: false, componentType: false, status: false, sizes: [] },
          requiredProps: ['label', 'value', 'price', 'soldOut'],
          propTypes: { label: 'string', value: 'number', price: 'number', soldOut: 'boolean' },
          exactProps: true,
          slots: [],
          tokenRefs: [],
        },
      ],
    } as AtomManifest;
    const { contentHash: _stale, ...withoutHash } = localManifest;
    localManifest.contentHash = createHash('sha256')
      .update(canonicalStringify(withoutHash))
      .digest('hex');
    const examples = buildComponentExamples(localManifest);
    const reservation = examples.find((e) => e.id === 'reservation-card');
    expect(reservation?.plan.root.props).toEqual({ title: '예시' });
    expect(reservation?.plan.root.children?.map((c) => c.component)).toEqual(['badge', 'button']);
    expect(reservation?.reactCode).toContain('title="예시"');
    const priceTag = examples.find((e) => e.id === 'price-tag');
    expect(priceTag?.plan.root.props).toEqual({ label: '예시', value: 70, price: 1, soldOut: false });
    expect(priceTag?.reactCode).toContain('price={1}');
    expect(priceTag?.reactCode).toContain('soldOut={false}');
    expect(priceTag?.plan.root.children).toBeUndefined();
  });

  it('docs/component-examples.md is in sync with the manifest', () => {
    const docs = readTextFileSync(path.join(REPO, 'docs', 'component-examples.md'));
    expect(docs).toBe(renderComponentExamplesMarkdown(manifest));
  });
});
