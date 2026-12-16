import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildTemplateGallery, renderTemplateGallery } from '../lib/services/templateGallery';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('template gallery', () => {
  it('covers every manifest template with plan, code, and Figma readiness', () => {
    const entries = buildTemplateGallery(manifest);
    expect(entries.map((e) => e.id)).toEqual(manifest.templates.map((t) => t.id).sort());
    for (const entry of entries) {
      expect(entry.nodeCount).toBeGreaterThan(0);
      expect(JSON.parse(entry.planJson).root).toBeTruthy();
      expect(entry.reactCode).toContain("from '@/components/ui/");
      expect(entry.reactCode).not.toMatch(/#[0-9a-f]{6}/i);
      // Nothing synced yet: every used component is listed for sync.
      expect([...entry.figmaSyncRequired].sort()).toEqual([...entry.componentRefs].sort());
    }
  });

  it('docs/template-gallery.md is in sync with the manifest', () => {
    const docs = fs.readFileSync(path.join(REPO, 'docs', 'template-gallery.md'), 'utf-8');
    expect(docs).toBe(renderTemplateGallery(manifest));
  });
});
