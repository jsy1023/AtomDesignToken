import { readTextFileSync } from './helpers/readText';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { buildVariantMatrix, renderVariantMatrixMarkdown } from '../lib/services/variantMatrix';

const manifest = JSON.parse(
  readTextFileSync(path.join(process.cwd(), 'atom.manifest.json')),
) as AtomManifest;

describe('variant matrix docs', () => {
  it('covers every registered component', () => {
    const rows = buildVariantMatrix(manifest);
    expect(rows).toHaveLength(manifest.components.length);
    expect(rows.find((r) => r.id === 'button')?.variants).toContain('primary');
    expect(rows.every((r) => r.combinations >= 1)).toBe(true);
  });

  it('docs/variant-matrix.md is in sync with the manifest', () => {
    const doc = readTextFileSync(path.join(process.cwd(), 'docs', 'variant-matrix.md'));
    expect(doc).toBe(renderVariantMatrixMarkdown(manifest));
  });
});
