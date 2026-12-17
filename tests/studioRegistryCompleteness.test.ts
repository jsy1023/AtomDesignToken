import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_STUDIO_COMPONENTS } from '../lib/data/studioData';

// DocsSidebar only renders these category groups; a component whose
// category falls outside them is registered but invisible in the docs.
const SIDEBAR_CATEGORIES = new Set(['form', 'feedback', 'navigation', 'data', 'layout']);

describe('studio registry completeness', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
  ) as { components: { id: string; variants: string[] }[] };

  it('every manifest component is in the studio registry (sidebar/studio discoverable)', () => {
    const registryIds = new Set(INITIAL_STUDIO_COMPONENTS.map((c) => c.id));
    const missing = manifest.components.map((c) => c.id).filter((id) => !registryIds.has(id));
    expect(missing).toEqual([]);
  });

  it('every registry component uses a category the docs sidebar renders', () => {
    const hidden = INITIAL_STUDIO_COMPONENTS.filter(
      (c) => !SIDEBAR_CATEGORIES.has(c.category.toLowerCase()),
    ).map((c) => `${c.id}:${c.category}`);
    expect(hidden).toEqual([]);
  });

  it('registry variant ids match the manifest variants', () => {
    const byId = new Map(INITIAL_STUDIO_COMPONENTS.map((c) => [c.id, c]));
    const mismatched = manifest.components
      .filter((c) => {
        const entry = byId.get(c.id);
        if (!entry) return false;
        const registryVariants = entry.variables.map((v) => v.id).sort();
        return JSON.stringify(registryVariants) !== JSON.stringify([...c.variants].sort());
      })
      .map((c) => c.id);
    expect(mismatched).toEqual([]);
  });
});
