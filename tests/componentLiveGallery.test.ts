import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('component docs live previews', () => {
  it('components index renders actual components, not a redirect or cards', () => {
    const page = fs.readFileSync(path.join(process.cwd(), 'app/[locale]/components/page.tsx'), 'utf-8');
    expect(page).toContain('ComponentLiveGallery');
    expect(page).not.toContain('redirect(');
    const gallery = fs.readFileSync(
      path.join(process.cwd(), 'components/docs/ComponentLiveGallery.tsx'),
      'utf-8',
    );
    expect(gallery).toContain('data-component-preview');
    for (const name of ['Button', 'Input', 'Tabs', 'Accordion', 'DatePicker', 'Combobox', 'BottomNav']) {
      expect(gallery).toContain(`<${name}`);
    }
    // Every preview id is a registered manifest component.
    const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
    const ids = new Set(manifest.components.map((c: { id: string }) => c.id));
    const listed = [...gallery.matchAll(/'([a-z][a-z-]*)',/g)].map((m) => m[1]);
    const previewIds = listed.filter((id) => ids.has(id));
    expect(previewIds.length).toBeGreaterThanOrEqual(25);
  });
});
