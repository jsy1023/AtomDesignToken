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

  it('gallery covers every manifest component with filter, search, and add-command copy', () => {
    const gallery = fs.readFileSync(
      path.join(process.cwd(), 'components/docs/ComponentLiveGallery.tsx'),
      'utf-8',
    );
    const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
    const manifestIds = manifest.components.map((c: { id: string }) => c.id) as string[];
    expect(manifestIds).toHaveLength(43);

    // LIVE_GALLERY_IDS lists exactly the registered components (no missing 16).
    const idsBlock = gallery.match(/LIVE_GALLERY_IDS = \[([\s\S]*?)\] as const/);
    expect(idsBlock).not.toBeNull();
    const galleryIds = [...idsBlock![1].matchAll(/'([a-z][a-z-]*)'/g)].map((m) => m[1]);
    expect([...galleryIds].sort()).toEqual([...manifestIds].sort());

    // Overlay components preview through a safe trigger, not an open overlay.
    for (const name of ['Modal', 'Sheet', 'Offcanvas', 'Toast', 'CommandPalette', 'Table', 'Chart', 'Calendar', 'Sidebar', 'Navbar', 'Nav', 'Tree', 'Layout', 'Container', 'TokenSelect', 'ThemeSwitcher']) {
      expect(gallery).toContain(`<${name}`);
    }
    expect(gallery).toContain('trigger=');

    // Category filter (Nav pills), live search (Input), one-click add copy, detail links.
    expect(gallery).toContain('variant="pills"');
    expect(gallery).toContain('data-testid="component-gallery-search"');
    expect(gallery).toContain('navigator.clipboard.writeText(`npx atomsystem add ${id}`)');
    expect(gallery).toContain('href={`/components/${id}`}');

    // Flat semantic-token styling only: no shadow utilities, no raw hex.
    expect(gallery).not.toMatch(/\bshadow-(xs|sm|md|lg|xl|2xl|inner)\b/);
    expect(gallery).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(gallery).toContain('border-(--border-subtle)');
    expect(gallery).toContain('bg-(--bg-primary)');
  });
});
