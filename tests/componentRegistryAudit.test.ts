import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('component registry completeness audit', () => {
  it('every manifest component has source, docs entry, Figma name, slots, index export', () => {
    const docs = fs.readFileSync(path.join(REPO, 'docs/component-registry.md'), 'utf-8');
    const index = fs.readFileSync(path.join(REPO, 'components/ui/index.ts'), 'utf-8');
    const gaps: string[] = [];
    for (const c of manifest.components) {
      if (!c.sourcePath || !fs.existsSync(path.join(REPO, c.sourcePath))) gaps.push(`${c.id}: source`);
      if (!c.figma?.componentSetName) gaps.push(`${c.id}: figma name`);
      if (!Array.isArray(c.slots)) gaps.push(`${c.id}: slots`);
      if (!docs.includes(`\`${c.id}\``)) gaps.push(`${c.id}: docs entry`);
      const base = c.sourcePath?.split('/').pop()?.replace(/\.tsx?$/, '');
      if (!base || !index.includes(`./${base}`)) gaps.push(`${c.id}: index export`);
    }
    expect(gaps).toEqual([]);
    expect(manifest.components.length).toBeGreaterThanOrEqual(36);
  });
});
