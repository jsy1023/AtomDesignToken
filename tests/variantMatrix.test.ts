import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { buildVariantMatrix, renderVariantMatrixMarkdown } from '../lib/services/variantMatrix';

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('variant matrix docs', () => {
  it('covers every registered component', () => {
    const rows = buildVariantMatrix(manifest);
    expect(rows).toHaveLength(manifest.components.length);
    expect(rows.find((r) => r.id === 'button')?.variants).toContain('primary');
    expect(rows.every((r) => r.combinations >= 1)).toBe(true);
  });

  it('docs/variant-matrix.md is in sync with the manifest', () => {
    const doc = fs.readFileSync(path.join(process.cwd(), 'docs', 'variant-matrix.md'), 'utf-8');
    expect(doc).toBe(renderVariantMatrixMarkdown(manifest));
  });
});
