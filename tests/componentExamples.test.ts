import { readTextFileSync } from './helpers/readText';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildComponentExamples, renderComponentExamplesMarkdown } from '../lib/services/componentExamples';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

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

  it('docs/component-examples.md is in sync with the manifest', () => {
    const docs = readTextFileSync(path.join(REPO, 'docs', 'component-examples.md'));
    expect(docs).toBe(renderComponentExamplesMarkdown(manifest));
  });
});
