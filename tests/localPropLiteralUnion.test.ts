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

function localManifestWithTone(): AtomManifest {
  const card = manifest.components.find((c) => c.id === 'card')!;
  const local = {
    ...manifest,
    components: [
      ...manifest.components,
      {
        ...card,
        id: 'tone-tag',
        name: 'ToneTag (tone-tag)',
        origin: 'local' as const,
        sourcePath: 'src/components/ToneTag.tsx',
        props: ['label', 'tone', 'level', 'mixed'],
        variants: ['default'],
        types: ['standard'],
        statuses: ['default'],
        planAxes: { variant: false, variable: false, componentType: false, status: false, sizes: [] },
        requiredProps: ['label', 'tone', 'level', 'mixed'],
        propTypes: { label: 'string', mixed: ['string', 'number'] },
        propOptions: { tone: ['hot', 'cold'], level: [1, 2, 3] },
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

describe('local component literal-union props', () => {
  it('records literal options and mixed primitive types from the source signature', () => {
    const extracted = extractSourceProps(
      [
        'interface ToneTagProps {',
        '  label: string;',
        "  tone: 'hot' | 'cold';",
        '  level: 1 | 2 | 3;',
        '  flag?: true | undefined;',
        '  mixed: string | number;',
        "  widened: string | 'hot';",
        '  rich: { nested: string };',
        '}',
        'export function ToneTag(props: ToneTagProps) { return null; }',
      ].join('\n'),
      'ToneTag'
    );
    expect(extracted?.options).toEqual({
      tone: ['hot', 'cold'],
      level: [1, 2, 3],
      flag: [true],
    });
    expect(extracted?.types).toEqual({
      label: 'string',
      mixed: ['string', 'number'],
      widened: 'string',
    });
  });

  it('rejects plan values outside the recorded options / mixed types', () => {
    const local = localManifestWithTone();
    const bad = validateCompositionRequest(
      {
        id: 'bad',
        name: 'bad',
        root: {
          component: 'tone-tag',
          props: { label: 'x', tone: 'warm', level: 4, mixed: true },
        },
      },
      local
    );
    expect(bad.report.ok).toBe(false);
    expect(bad.report.errors.map((e) => e.path)).toEqual(
      expect.arrayContaining(['root.props.tone', 'root.props.level', 'root.props.mixed'])
    );

    const good = validateCompositionRequest(
      {
        id: 'good',
        name: 'good',
        root: {
          component: 'tone-tag',
          props: { label: 'x', tone: 'cold', level: 2, mixed: 3 },
        },
      },
      local
    );
    expect(good.report.ok, JSON.stringify(good.report.errors)).toBe(true);
  });

  it('fills required literal-union props in examples with a real option', () => {
    const local = localManifestWithTone();
    const component = local.components.find((c) => c.id === 'tone-tag')!;
    const example = buildComponentExample(local, component);
    expect(example.plan.root.props).toMatchObject({ tone: 'hot', level: 1 });
    expect(example.reactCode).toContain('tone="hot"');
    expect(example.reactCode).toContain('level={1}');
  });
});
